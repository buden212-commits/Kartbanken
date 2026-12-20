import { MercatorCoordinate, type CustomLayerInterface, type Map as MapLibreMap } from "maplibre-gl";
import type { ImageCorners, OverviewTile } from "@/lib/overview/placement";

export const OVERVIEW_MOSAIC_LAYER_ID = "overview-mosaic";

const VERT = `#version 300 es
in vec2 a_pos;
in vec2 a_uv;
uniform mat4 u_matrix;
out vec2 v_uv;
void main() {
  gl_Position = u_matrix * vec4(a_pos, 0.0, 1.0);
  v_uv = a_uv;
}`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
in vec2 v_uv;
out vec4 outColor;
void main() {
  vec4 color = texture(u_tex, v_uv);
  // Empty parts of a sheet stay clear so the map underneath can show.
  // Ink was antialiased against white paper, so a half-covered pixel is pale
  // and see-through. Put that ink back on white and draw it solid.
  if (color.a < 0.15) discard;
  vec3 onPaper = color.rgb * color.a + vec3(1.0) * (1.0 - color.a);
  outColor = vec4(onPaper, 1.0);
}`;

/** Screen-space composite of the offscreen mosaic. v = 0 is the bottom of the framebuffer texture. */
const COMP_VERT = `#version 300 es
in vec2 a_pos;
in vec2 a_uv;
out vec2 v_uv;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
  v_uv = a_uv;
}`;

const COMP_FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
in vec2 v_uv;
out vec4 outColor;
void main() {
  vec4 color = texture(u_tex, v_uv);
  if (color.a < 0.04) discard;
  outColor = color;
}`;

type GpuTile = {
  key: string;
  url: string;
  coordinates: ImageCorners;
  image: HTMLImageElement | null;
  texture: WebGLTexture | null;
};

export type OverviewMosaicLayer = CustomLayerInterface & {
  setTiles(tiles: readonly OverviewTile[]): void;
};

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("Översiktsshader:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function createOverviewMosaicLayer(): OverviewMosaicLayer {
  let gl: WebGL2RenderingContext | null = null;
  let map: MapLibreMap | null = null;
  let program: WebGLProgram | null = null;
  let compProgram: WebGLProgram | null = null;
  let posBuffer: WebGLBuffer | null = null;
  let uvBuffer: WebGLBuffer | null = null;
  let compPosBuffer: WebGLBuffer | null = null;
  let compUvBuffer: WebGLBuffer | null = null;
  let posLoc = -1;
  let uvLoc = -1;
  let matrixLoc: WebGLUniformLocation | null = null;
  let compPosLoc = -1;
  let compUvLoc = -1;
  let frameBuffer: WebGLFramebuffer | null = null;
  let frameTexture: WebGLTexture | null = null;
  let frameWidth = 0;
  let frameHeight = 0;
  const tiles: GpuTile[] = [];
  const uv = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);
  const compPos = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const compUv = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);

  const ensureFrame = (context: WebGL2RenderingContext) => {
    const width = context.drawingBufferWidth;
    const height = context.drawingBufferHeight;
    if (frameBuffer && frameTexture && width === frameWidth && height === frameHeight) return;
    if (frameTexture) context.deleteTexture(frameTexture);
    if (frameBuffer) context.deleteFramebuffer(frameBuffer);
    frameWidth = width;
    frameHeight = height;
    frameTexture = context.createTexture();
    frameBuffer = context.createFramebuffer();
    if (!frameTexture || !frameBuffer) return;
    context.bindTexture(context.TEXTURE_2D, frameTexture);
    context.texImage2D(
      context.TEXTURE_2D,
      0,
      context.RGBA,
      width,
      height,
      0,
      context.RGBA,
      context.UNSIGNED_BYTE,
      null,
    );
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAG_FILTER, context.LINEAR);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE);
    context.bindFramebuffer(context.FRAMEBUFFER, frameBuffer);
    context.framebufferTexture2D(
      context.FRAMEBUFFER,
      context.COLOR_ATTACHMENT0,
      context.TEXTURE_2D,
      frameTexture,
      0,
    );
  };

  const upload = (tile: GpuTile) => {
    if (!gl || tile.texture || !tile.image?.complete || tile.image.naturalWidth === 0) return;
    const texture = gl.createTexture();
    if (!texture || !tile.image) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    // v = 0 is the north edge of the sheet, and the raster has north at the top.
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tile.image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    tile.texture = texture;
  };

  const layer: OverviewMosaicLayer = {
    id: OVERVIEW_MOSAIC_LAYER_ID,
    type: "custom",
    renderingMode: "2d",

    onAdd(nextMap, context) {
      map = nextMap;
      gl = context;
      const vert = compile(context, context.VERTEX_SHADER, VERT);
      const frag = compile(context, context.FRAGMENT_SHADER, FRAG);
      if (!vert || !frag) return;
      const nextProgram = context.createProgram();
      if (!nextProgram) return;
      context.attachShader(nextProgram, vert);
      context.attachShader(nextProgram, frag);
      context.linkProgram(nextProgram);
      if (!context.getProgramParameter(nextProgram, context.LINK_STATUS)) {
        console.warn("Översiktsshader:", context.getProgramInfoLog(nextProgram));
        return;
      }
      program = nextProgram;
      const compVert = compile(context, context.VERTEX_SHADER, COMP_VERT);
      const compFrag = compile(context, context.FRAGMENT_SHADER, COMP_FRAG);
      if (compVert && compFrag) {
        const nextComp = context.createProgram();
        if (nextComp) {
          context.attachShader(nextComp, compVert);
          context.attachShader(nextComp, compFrag);
          context.linkProgram(nextComp);
          if (context.getProgramParameter(nextComp, context.LINK_STATUS)) {
            compProgram = nextComp;
            compPosLoc = context.getAttribLocation(nextComp, "a_pos");
            compUvLoc = context.getAttribLocation(nextComp, "a_uv");
          }
        }
      }
      posLoc = context.getAttribLocation(nextProgram, "a_pos");
      uvLoc = context.getAttribLocation(nextProgram, "a_uv");
      matrixLoc = context.getUniformLocation(nextProgram, "u_matrix");
      posBuffer = context.createBuffer();
      uvBuffer = context.createBuffer();
      compPosBuffer = context.createBuffer();
      compUvBuffer = context.createBuffer();
      context.bindBuffer(context.ARRAY_BUFFER, uvBuffer);
      context.bufferData(context.ARRAY_BUFFER, uv, context.STATIC_DRAW);
      context.bindBuffer(context.ARRAY_BUFFER, compPosBuffer);
      context.bufferData(context.ARRAY_BUFFER, compPos, context.STATIC_DRAW);
      context.bindBuffer(context.ARRAY_BUFFER, compUvBuffer);
      context.bufferData(context.ARRAY_BUFFER, compUv, context.STATIC_DRAW);
      for (const tile of tiles) upload(tile);
    },

    onRemove() {
      if (gl) {
        for (const tile of tiles) {
          if (tile.texture) gl.deleteTexture(tile.texture);
          tile.texture = null;
        }
        if (program) gl.deleteProgram(program);
        if (compProgram) gl.deleteProgram(compProgram);
        if (posBuffer) gl.deleteBuffer(posBuffer);
        if (uvBuffer) gl.deleteBuffer(uvBuffer);
        if (compPosBuffer) gl.deleteBuffer(compPosBuffer);
        if (compUvBuffer) gl.deleteBuffer(compUvBuffer);
        if (frameTexture) gl.deleteTexture(frameTexture);
        if (frameBuffer) gl.deleteFramebuffer(frameBuffer);
      }
      program = null;
      compProgram = null;
      posBuffer = null;
      uvBuffer = null;
      compPosBuffer = null;
      compUvBuffer = null;
      frameBuffer = null;
      frameTexture = null;
      frameWidth = 0;
      frameHeight = 0;
      gl = null;
      map = null;
    },

    setTiles(next) {
      const wanted = new Set(next.map((tile) => tile.key));
      for (let i = tiles.length - 1; i >= 0; i--) {
        const tile = tiles[i]!;
        if (wanted.has(tile.key)) continue;
        if (gl && tile.texture) gl.deleteTexture(tile.texture);
        tiles.splice(i, 1);
      }
      const have = new Set(tiles.map((tile) => tile.key));
      for (const tile of next) {
        if (have.has(tile.key)) continue;
        const gpu: GpuTile = {
          key: tile.key,
          url: tile.url,
          coordinates: tile.coordinates,
          image: null,
          texture: null,
        };
        tiles.push(gpu);
        const image = new Image();
        image.onload = () => {
          if (!tiles.includes(gpu)) return;
          gpu.image = image;
          upload(gpu);
          map?.triggerRepaint();
        };
        image.onerror = () => {
          console.warn("Översiktsbild kunde inte laddas", tile.url);
        };
        image.src = tile.url;
      }
      const order = new Map(next.map((tile, index) => [tile.key, index]));
      tiles.sort((a, b) => (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0));
      map?.triggerRepaint();
    },

    render(context, options) {
      if (
        !program ||
        !compProgram ||
        !posBuffer ||
        !uvBuffer ||
        !compPosBuffer ||
        !compUvBuffer ||
        posLoc < 0 ||
        uvLoc < 0 ||
        compPosLoc < 0 ||
        compUvLoc < 0 ||
        !matrixLoc
      ) {
        return;
      }
      const matrix = options.modelViewProjectionMatrix;
      const mat = matrix instanceof Float32Array ? matrix : new Float32Array(matrix);

      const previousFramebuffer = context.getParameter(context.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
      const previousViewport = context.getParameter(context.VIEWPORT) as Int32Array;
      const previousBlend = context.isEnabled(context.BLEND);
      const previousDepth = context.isEnabled(context.DEPTH_TEST);
      const previousScissor = context.isEnabled(context.SCISSOR_TEST);
      const previousDepthMask = context.getParameter(context.DEPTH_WRITEMASK) as boolean;
      const previousSrcRgb = context.getParameter(context.BLEND_SRC_RGB) as number;
      const previousDstRgb = context.getParameter(context.BLEND_DST_RGB) as number;
      const previousSrcAlpha = context.getParameter(context.BLEND_SRC_ALPHA) as number;
      const previousDstAlpha = context.getParameter(context.BLEND_DST_ALPHA) as number;
      const previousColorMask = context.getParameter(context.COLOR_WRITEMASK) as [
        boolean,
        boolean,
        boolean,
        boolean,
      ];

      ensureFrame(context);
      if (!frameBuffer || !frameTexture) return;

      // Larger sheets are drawn first. A smaller sheet only covers them where it
      // has ink, so an empty margin does not hide the map underneath.
      context.bindFramebuffer(context.FRAMEBUFFER, frameBuffer);
      context.viewport(0, 0, frameWidth, frameHeight);
      context.disable(context.SCISSOR_TEST);
      context.disable(context.DEPTH_TEST);
      context.depthMask(false);
      context.colorMask(true, true, true, true);
      context.clearColor(0, 0, 0, 0);
      context.clear(context.COLOR_BUFFER_BIT);
      context.enable(context.BLEND);
      context.useProgram(program);
      context.uniformMatrix4fv(matrixLoc, false, mat);
      context.bindBuffer(context.ARRAY_BUFFER, uvBuffer);
      context.enableVertexAttribArray(uvLoc);
      context.vertexAttribPointer(uvLoc, 2, context.FLOAT, false, 0, 0);

      const positions = new Float32Array(8);
      const worldSize =
        (map as { transform?: { worldSize?: number } } | null)?.transform?.worldSize ??
        512 * 2 ** (map?.getZoom() ?? 0);
      for (const tile of tiles) {
        upload(tile);
        if (!tile.texture) continue;
        for (let i = 0; i < 4; i++) {
          const corner = tile.coordinates[i]!;
          const mercator = MercatorCoordinate.fromLngLat({ lng: corner[0], lat: corner[1] });
          positions[i * 2] = mercator.x * worldSize;
          positions[i * 2 + 1] = mercator.y * worldSize;
        }
        context.bindBuffer(context.ARRAY_BUFFER, posBuffer);
        context.bufferData(context.ARRAY_BUFFER, positions, context.DYNAMIC_DRAW);
        context.enableVertexAttribArray(posLoc);
        context.vertexAttribPointer(posLoc, 2, context.FLOAT, false, 0, 0);
        context.bindTexture(context.TEXTURE_2D, tile.texture);
        context.enable(context.BLEND);
        context.blendFunc(context.SRC_ALPHA, context.ONE_MINUS_SRC_ALPHA);
        context.drawArrays(context.TRIANGLE_FAN, 0, 4);
      }

      context.bindFramebuffer(context.FRAMEBUFFER, previousFramebuffer);
      context.viewport(previousViewport[0]!, previousViewport[1]!, previousViewport[2]!, previousViewport[3]!);
      if (previousScissor) context.enable(context.SCISSOR_TEST);
      if (previousDepth) context.enable(context.DEPTH_TEST);
      context.depthMask(previousDepthMask);
      context.useProgram(compProgram);
      context.bindBuffer(context.ARRAY_BUFFER, compPosBuffer);
      context.enableVertexAttribArray(compPosLoc);
      context.vertexAttribPointer(compPosLoc, 2, context.FLOAT, false, 0, 0);
      context.bindBuffer(context.ARRAY_BUFFER, compUvBuffer);
      context.enableVertexAttribArray(compUvLoc);
      context.vertexAttribPointer(compUvLoc, 2, context.FLOAT, false, 0, 0);
      context.bindTexture(context.TEXTURE_2D, frameTexture);
      context.enable(context.BLEND);
      context.blendFunc(context.SRC_ALPHA, context.ONE_MINUS_SRC_ALPHA);
      context.drawArrays(context.TRIANGLE_STRIP, 0, 4);

      context.blendFuncSeparate(previousSrcRgb, previousDstRgb, previousSrcAlpha, previousDstAlpha);
      context.colorMask(
        previousColorMask[0],
        previousColorMask[1],
        previousColorMask[2],
        previousColorMask[3],
      );
      if (!previousBlend) context.disable(context.BLEND);
    },
  };

  return layer;
}
