import Link from "next/link";
import type { ReactNode } from "react";
import { auth } from "@/auth";
import { HelpProcessDiagram } from "@/components/help-process-diagram";
import { canAdmin, canUpload, roleLabel } from "@/lib/auth/permissions";
import {
  accountRegistration,
  adminSystemFlow,
  adminUserFlow,
  areaManagement,
  checkoutFlow,
  checkoutSteps,
  compareFlow,
  courseFlow,
  fieldEditFlow,
  importPartialFlow,
  loginFlow,
  mapViewExport,
  notificationFlow,
  overviewSystem,
  passwordReset,
  publishFlow,
  roleHierarchy,
  suggestionFlow,
  suggestionSubmit,
  verifyFlow,
  versionUpload,
} from "@/lib/help/process-diagrams";

const sections = [
  { id: "oversikt", label: "Översikt" },
  { id: "kom-igang", label: "Kom igång" },
  { id: "roller", label: "Roller och behörigheter" },
  { id: "omraden", label: "Områden" },
  { id: "versioner", label: "Versionshantering" },
  { id: "checkout", label: "Checka ut och in" },
  { id: "faltredigering", label: "Fältredigering" },
  { id: "bana", label: "Lägg bana" },
  { id: "kartforslag", label: "Kartförslag" },
  { id: "publicering", label: "Publicering" },
  { id: "jamfor", label: "Jämföra versioner" },
  { id: "verifiera", label: "Verifiera" },
  { id: "kartvy", label: "Visa karta och export" },
  { id: "feedback", label: "Feedback om tjänsten" },
  { id: "admin", label: "Administration", adminOnly: true },
  { id: "faq", label: "Vanliga frågor" },
] as const;

function HelpSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">{children}</div>
    </section>
  );
}

function HelpList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export async function HelpPageContent() {
  const session = await auth();
  const role = session?.user.role;
  const showAdmin = !!(role && canAdmin(role));
  const showEditor = !!(role && canUpload(role));

  const visibleSections = sections.filter((s) => !("adminOnly" in s && s.adminOnly) || showAdmin);

  return (
    <div className="grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-12">
      <nav className="lg:sticky lg:top-24 lg:self-start" data-help-export-skip="true">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Innehåll</p>
        <ul className="mt-3 space-y-1 text-sm">
          {visibleSections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="block rounded-md px-2 py-1.5 text-slate-600 transition hover:bg-ifk-blue-pale hover:text-ifk-blue"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div id="help-export-body" className="space-y-12">
        <HelpSection id="oversikt" title="Översikt">
          <p>
            <strong>kartor.ifkmora.se</strong> är IFK Mora OK:s system för versionshantering och
            jämförelse av orienteringskartor i OCAD-format (.ocd). Du kan ladda upp nya versioner,
            granska skillnader mellan versioner, visa kartor i webbläsaren, exportera utsnitt som
            PDF eller OCAD, planera banor direkt på kartan, och — som redaktör — checka ut
            delområden för parallell redigering i OCAD.
          </p>
          <p>
            På guidesidan kan du ladda ner hela hjälpen som PDF (knappen{" "}
            <strong>Exportera PDF</strong> högst upp), inklusive flödesscheman — vänta tills
            knappen blir aktiv efter att diagrammen laddats.
          </p>
          <p>Huvudflödet för versionshantering ser ut så här:</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Logga in och välj ett område på startsidan.</li>
            <li>
              Ladda upp en ny .ocd-fil som skapar en ny version. Extra identiska objekt (samma
              symbol, geometri och text) tas bort automatiskt — ett per grupp behålls.
            </li>
            <li>Granska diff mot föregående version.</li>
            <li>Publicera versionen när den ska vara tillgänglig för läsare.</li>
          </ol>
          <p className="mt-4">Parallell redigering via utcheckning:</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Checka ut ett område på områdessidan och ladda ner utcheckning .ocd.</li>
            <li>Redigera i OCAD och checka in filen.</li>
            <li>Granska diff, bekräfta och låt administratör integrera ändringarna.</li>
          </ol>
          <p className="mt-4">
            Har du redan en del-.ocd som aldrig checkades ut här: använd «Importera delkarta» på
            områdessidan. Guiden skapar utcheckningen i efterhand.
          </p>
          <p className="mt-4">Banplanering:</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Öppna Lägg bana på områdessidan.</li>
            <li>Lägg ut start, kontroller (kod 31, 32 …) och mål. De ligger kvar på kartan till nästa bana.</li>
            <li>Välj Rita bana och klicka start, sedan kontrollerna i banordning. Avsluta med mål.</li>
            <li>Spara banan. När du väljer Ny bana ligger start, kontroller och mål kvar; besöksnumren 1, 2, 3 … försvinner så att koderna 31, 32 … syns igen. Rita nästa bana genom att klicka i ordning.</li>
          </ol>
          <p className="mt-4">Fältredigering (direkt i webben):</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Öppna Fältredigering på områdessidan (kräver behörighet).</li>
            <li>Rita ett område (max 1 km²) och redigera kartobjekt i webbläsaren.</li>
            <li>Checka in — administratör godkänner innan ny version skapas.</li>
          </ol>
          <HelpProcessDiagram
            title="Översikt — huvudflöden i systemet"
            chart={overviewSystem}
            caption="Versionshantering är kärnflödet; utcheckning, fältredigering, banor, kartförslag och verifiering sker parallellt."
          />
        </HelpSection>

        <HelpSection id="kom-igang" title="Kom igång">
          <h3 className="font-medium text-slate-900">Skapa konto</h3>
          <p>
            Gå till <Link href="/login" className="link-primary">inloggningssidan</Link> och välj
            fliken <strong>Skapa konto</strong>. Fyll i namn, e-post och lösenord (minst 8 tecken).
            Ditt konto får statusen <em>Väntar på godkännande</em> tills en administratör godkänt
            det. Administratören får ett e-postmeddelande om SMTP är konfigurerat.
          </p>
          <HelpProcessDiagram title="Flöde — skapa konto" chart={accountRegistration} />

          <h3 className="font-medium text-slate-900">Logga in</h3>
          <p>
            Använd e-post och lösenord på inloggningssidan. Om kontot ännu inte godkänts kan du
            inte logga in — du får meddelandet att kontot väntar på godkännande. Kontakta klubbens
            administratör om det dröjer. När administratören godkänner ditt konto skickas ett
            e-postmeddelande med vilken behörighet du fått och länk till inloggning (kräver
            konfigurerad SMTP).
          </p>
          <p className="mt-3">
            Klubbmedlemmar kan i stället välja <strong>Logga in med Google</strong>. Google-kontots
            verifierade e-post jämförs med Eventor. Stämmer inte e-posten räcker ett unikt för- och
            efternamn. Du får då läsbehörighet direkt, tills en administratör sätter en annan roll.
            Delar flera medlemmar samma namn måste e-posten vara den som står i Eventor. Saknas
            träff kan du skapa konto och vänta på godkännande. Ett konto som redan har en roll
            behåller den när du loggar in med samma e-post.
          </p>
          <HelpProcessDiagram title="Flöde — logga in" chart={loginFlow} />

          <h3 className="font-medium text-slate-900">Glömt lösenord</h3>
          <p>
            På inloggningssidan, klicka <strong>Glömt lösenord?</strong> och ange din e-postadress.
            Om adressen finns registrerad skickas ett tillfälligt lösenord som gäller i en timme.
            Logga in med det tillfälliga lösenordet — du omdirigeras då till att välja ett nytt
            eget lösenord innan du kan använda systemet.
          </p>
          <HelpProcessDiagram title="Flöde — glömt lösenord" chart={passwordReset} />

          <h3 className="font-medium text-slate-900">Min profil</h3>
          <p>
            Klicka på <strong>ditt namn</strong> i sidhuvudet för att öppna profildialogen. Där ser
            du din behörighet (roll), kan styra e-postnotiser och byta lösenord.
          </p>
          <HelpList
            items={[
              "«?» — i rubrikraden bredvid avsnittets titel, eller i tabellens kolumnrubriker (t.ex. versionshistorik)",
              "Behörighet — visar din roll (läsare, redaktör eller administratör) och vad den innebär",
              "Notiser — kryssa i e-postnotiser vid nya versioner, utcheckning och incheckning; valfritt bifoga .ocd",
              "Lösenord — byt lösenord med nuvarande lösenord som bekräftelse",
            ]}
          />

          <h3 className="font-medium text-slate-900">Navigation</h3>
          <HelpList
            items={[
              "Område — startsidan med alla kartområden",
              "Kartöversikt — alla orienteringskartor placerade på en bakgrundskarta (/oversikt)",
              "Visste du att… — dagens tips om en funktion du kanske inte känner till (länk till hjälpen)",
              "Verifiera — tillfällig jämförelse utan uppladdning",
              "Hjälp — översikt, guide, självstudier, buggar och förbättringsförslag (/hjalp)",
              "Admin — användare, lagring, loggning och inställningar (endast administratörer)",
            ]}
          />
        </HelpSection>

        <HelpSection id="roller" title="Roller och behörigheter">
          <p>Din roll styr vad du kan se och göra i systemet.</p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
                  <th className="px-4 py-3 font-medium">Roll</th>
                  <th className="px-4 py-3 font-medium">Behörigheter</th>
                </tr>
              </thead>
              <tbody className="text-slate-700">
                <tr className="border-b border-slate-100">
                  <td className="px-4 py-3 font-medium">Läsare</td>
                  <td className="px-4 py-3">
                    Visar <strong>publicerade</strong> kartversioner, skapar kartförslag och egna
                    banor. Ser bara områden med publicerad karta — inga utcheckningar. Kan få
                    e-postnotiser men inte .ocd-bilaga. Kan få rättigheten{" "}
                    <strong>Fältredigering</strong> av administratör.
                  </td>
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="px-4 py-3 font-medium">Redaktör</td>
                  <td className="px-4 py-3">
                    Allt läsare kan, plus ladda upp versioner, publicera/avpublicera, se
                    opublicerade versioner, checka ut/in områden och importera en delkarta som
                    aldrig checkades ut här. Fältredigering kräver uttrycklig tilldelning (som för
                    läsare).
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Administratör</td>
                  <td className="px-4 py-3">
                    Allt redaktör kan, plus skapa områden, redigera områdesnamn och typ, radera områden,
                    godkänna konton, avbryta utcheckningar och fältredigeringar, integrera
                    incheckningar, tilldela fältredigering och hantera systeminställningar.
                    Administratörer har alltid fältredigering.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {role && (
            <p className="rounded-lg border border-ifk-blue/20 bg-ifk-blue-pale px-4 py-3 text-ifk-blue">
              Du är inloggad som <strong>{session?.user.name?.trim() || session?.user.email}</strong>{" "}
              med rollen <strong>{roleLabel(role)}</strong>.
            </p>
          )}
          <HelpProcessDiagram
            title="Behörighetsnivåer"
            chart={roleHierarchy}
            caption="Varje högre roll inkluderar allt som lägre roller kan göra."
          />
        </HelpSection>

        <HelpSection id="omraden" title="Områden">
          <p>
            Startsidan visar alla kartområden i klubben. Varje rad visar områdesnamn med typikon
            (träd för orientering, hus för sprint, cykel för MTBO, skidor för SkidO), senaste
            version, uppladdningsdatum, filstorlek och vem som laddade upp. Listan visas först;
            formuläret <strong>Skapa nytt kartområde</strong> finns under listan.
          </p>
          <p>Klicka på ett områdesnamn för att öppna detaljsidan med full versionshistorik.</p>
          <p>
            <strong>Kartöversikt</strong> i menyn visar alla områden av typen Orientering på en
            gemensam bakgrundskarta, med kartbilden på rätt plats. Skogen är genomskinlig så
            bakgrundskartan syns där, men färger och streck ritas heldragna. Zoomar du in används
            den skarpaste färdiga kartbilden. Bakgrundskartan är nedtonad, och släcks helt när hela
            fönstret ligger inne i en orienteringskarta. Zoomar du ut så att fönstret går utanför
            kartan tänds den igen. Där kartor täcker samma mark syns den
            övre kartan där den har kartbild, och kartan under där den övre är tom. Klicka på en karta eller på
            namnet i listan för att öppna området. Områden som saknar georeferering, eller där
            kartbilden inte är klar, listas bredvid i stället för att ritas ut. Sprint, MTBO och
            SkidO ingår inte.
          </p>
          {showAdmin && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="font-medium text-slate-900">Administratörer</p>
              <p className="mt-1">
                Skapa nya områden med namn, typ och valfri beskrivning. Typen (Orientering, Sprint,
                MTBO eller SkidO) ger en ikon till vänster om namnet. Ett område är en logisk
                behållare — den första versionen laddas upp på områdets detaljsida. Ändra
                visningsnamn och typ via ikonen <strong>Redigera namn och typ</strong> bredvid
                titeln (URL:en
                ändras inte). Radera område via papperskorg-ikonen — detta tar bort alla versioner
                och tillhörande data permanent.
              </p>
            </div>
          )}
          <HelpProcessDiagram
            title="Flöde — områden"
            chart={areaManagement}
            caption="Alla godkända användare bläddrar och öppnar områden; skapa, byta namn/typ och radera kräver administratör."
          />
        </HelpSection>

        <HelpSection id="versioner" title="Versionshantering">
          <p>
            Varje uppladdning av en .ocd-fil skapar en ny version. Tidigare versioner behålls och
            kan jämföras eller laddas ner.
          </p>
          {showEditor ? (
            <>
              <h3 className="font-medium text-slate-900">Ladda upp ny version</h3>
              <HelpList
                items={[
                  "Öppna området — den publicerade kartan visas överst (gul statusbanner ligger alltid ovanför när något kräver uppmärksamhet)",
                  "Under Versionshistorik finns «Ladda upp ny version» (fällbar, stängd som standard) — öppna den och välj OCAD-fil (.ocd)",
                  "Lägg till en valfri kommentar, t.ex. vad som ändrats",
                  "Efter uppladdning jämförs automatiskt mot föregående version",
                  "Nya versioner är opublicerade tills du markerar dem som publicerade",
                  "Prenumeranter får e-post om ny version (om SMTP och notiser är aktiverade)",
                  "Kartförslag, Aktiva utcheckningar, Banor, kartöversikter och Utcheckningshistorik är fällbara och stängda som standard",
                ]}
              />
            </>
          ) : (
            <p>
              Som läsare ser du publicerade versioner. Oppublicerade versioner visas som{" "}
              <em>Ej tillgänglig för läsare</em>.
            </p>
          )}
          <h3 className="font-medium text-slate-900">Åtgärder per version</h3>
          <p>
            I versionshistoriken finns ikonknappar med tooltips för ladda ner, jämföra, publicera
            och radera. Klicka på raden (version, datum, storlek, uppladdare, kommentar eller status) för att öppna kartan.
          </p>
          <HelpList
            items={[
              "Ladda ner — hämta originalfilen (.ocd)",
              "Jämför — diff mot föregående version",
              "Visa karta — klicka på raden i tabellen eller öppna via ikonmenyn",
              "Öppna i nytt fönster — helskärmsvy utan sidhuvud",
              "Publicera — kryssa i Publicerad (redaktör/admin)",
            ]}
          />
          <h3 className="font-medium text-slate-900">Versionshistorik</h3>
          <p>
            Tabellen visar version och datum i samma kolumn. Hela raden (utom Pub. och
            Åtgärder) öppnar kartan vid klick; klockslag i tooltip. Endast den
            senaste versionen kan vara ihopfälld som standard beroende på vy — expandera för att se
            alla versioner.
          </p>
          {showEditor && (
            <HelpProcessDiagram title="Flöde — ladda upp ny version" chart={versionUpload} />
          )}
        </HelpSection>

        <HelpSection id="checkout" title="Checka ut och in">
          <p>
            Utcheckning låter redaktörer reservera ett delområde på kartan, ladda ner en utcheckning
            .ocd-fil för redigering i OCAD, och sedan checka in ändringarna för granskning och
            integration. Redaktörer och administratörer ser aktiva utcheckningsområden som färgade
            överlagringar med vem som checkat ut och när.
          </p>
          <p>
            Vill du redigera kartan direkt i webbläsaren istället för i OCAD? Se kapitlet{" "}
            <a href="#faltredigering" className="link-primary">
              Fältredigering
            </a>
            .
          </p>

          {showEditor ? (
            <>
              <h3 className="font-medium text-slate-900">Checka ut område</h3>
              <HelpList
                items={[
                  "Öppna området och klicka Checka ut område (blå knapp bredvid karttiteln — samma stil som övriga åtgärder)",
                  "Välj verktyg: Panorera (standard), rektangel eller polygon",
                  "Rita området på kartan och bekräfta urvalet — kartan använder tiles för smidigare zoom/pan (särskilt på stora kartor); första gången kan tiles byggas en stund med räknare (X av Y rutor)",
                  "Klicka Checka ut område — du kommer till utcheckningssidan",
                  "Välj OCAD-format när du skapar utcheckningen — bara versioner med samma objektformat som kartan (OCAD 12 och OCAD 2018 går att växla emellan; 10 och 11 kan inte konverteras här)",
                  "På utcheckningssidan kan du ladda ner som OCAD (.ocd) i en kompatibel version, eller som OpenOrienteering Mapper (.omap)",
                  "Öppna och spara .ocd i OCAD innan du redigerar — filen genereras av systemet. .omap öppnas i Mapper 0.9.6 eller senare",
                  "Överlappande utcheckningar blockeras — vänta tills ett område frigörs",
                ]}
              />

              <h3 className="font-medium text-slate-900">Importera delkarta (utan föregående utcheckning)</h3>
              <HelpList
                items={[
                  "Öppna området och klicka «Importera delkarta» (bredvid Checka ut område)",
                  "Ladda upp den redigerade .ocd-filen — guiden visar spinner och vilket steg som pågår (uppladdning, parsning, jämförelse) medan den jämför mot aktuell kartversion",
                  "Steg 2: kontrollera att symbolnumren finns i den stora kartan — saknade symboler stoppar import",
                  "Steg 3: blå linje visar delkartans utbredning (rutnätskontur som följer objektens form och vikar). Blåtonat är den skyddade zonen där inget raderas automatiskt — 60 m in från delkartans innehåll, lika brett åt alla håll, plus eventuella tomrum där delkartan inte ritat något. Innanför den gröna streckade linjen jämförs borttag. Zooma med mushjul, nyp eller +/−, dra för att panorera, «Återställ» för att visa utbredningen igen. Status visar hur många objekt i området som jämförs (inte hela stora kartan)",
                  "Steg 4: orange/röda kantobjekt (klippta stubbar, överskridande och objekt i skyddad zon); de raderar inte originalet. Zonen mäts mot hela objektets geometri, så en bäck eller stig vars ände når snittet skyddas även om mitten ligger långt in",
                  "Steg 5: se tillagda, borttagna och ändrade objekt i området — samma lagerfilter som i steget Kanter. Klicka på en rad i listan för att zooma dit i kartan, eller på en markering i kartan för att välja motsvarande rad. Kryssa ur «Ta med» för en ändring som inte ska tillämpas (borttag → objektet behålls, tillägg → objektet importeras inte, ändring → originalets version behålls). Bortkryssade rader ritas grå i kartan och följer med utcheckningen, så de hoppas över även vid incheckningen",
                  "Kartan ligger alltid kvar under markeringarna i steg 4 och 5, så du kan bedöma varje ändring mot omgivningen. Linjer och ytor ritas med sin egen form (borttag streckat), punktobjekt som ihålig ring så symbolen under syns. «Dämpa kartan» lägger en slöja över kartan när markeringarna drunknar i kartfärgerna",
                  "Steg 6: bekräfta — systemet skapar en utcheckning i efterhand och checkar in filen",
                  "Därefter granskar du diffen och bekräftar som vid vanlig incheckning — ingen ny nedladdning eller incheckning behövs; admin integrerar till en ny version",
                ]}
              />
              <HelpProcessDiagram title="Steg för steg — importera delkarta" chart={importPartialFlow} />

              <h3 className="font-medium text-slate-900">Checka in och integrera</h3>
              <HelpList
                items={[
                  "Efter vanlig utcheckning: ladda upp den redigerade .ocd-filen via Checka in på utcheckningssidan (gäller inte Importera delkarta — där är filen redan incheckad)",
                  "Granska utcheckningsdiff (tillagda, borttagna, ändrade, symbol ändrad). Fliken Jämför visar kartan före och efter med ett skjutreglage — samma zoom och panorama på båda sidor. Framhäv-reglaget tonar ner den karta du inte vill se. Diffen matchar i första hand på samma geometri, så oförändrade objekt med nytt index i OCAD inte blir «nya». Sidan uppdateras automatiskt. Om något går fel, eller om Jämför saknas på en äldre incheckning: «Försök beräkna diff igen»",
                  "Validering stoppar integrering om nya eller ändrade objekt använder symboler som saknas i grundkartan. Du får också varning vid ändrad symboltabell, objekt utanför området, exakta dubbletter eller om filen inte ser ut att vara den utcheckade",
                  "Bekräfta integration — utcheckningen går till admin-bekräftelse (admin kan också integrera direkt utan din bekräftelse)",
                  "Administratör bekräftar och integrerar — en ny opublicerad kartversion skapas (publicera i versionshistoriken). Extra identiska objekt på hela kartan tas bort i den sparade versionen",
                  "Uppladdare i versionshistoriken är den som checkade in filen — inte administratören som integrerar",
                  "Efter integration: jämför, granska och publicera så att läsare ser ändringarna",
                  "Vid incheckning skickas e-post med .ocd-bilaga till admin och prenumeranter med «Bifoga .ocd»",
                ]}
              />
            </>
          ) : (
            <p>
              Som läsare ser du inte utcheckningsområden, aktiva utcheckningar eller
              utcheckningshistorik. Kontakta en redaktör om du behöver redigera kartor i OCAD.
            </p>
          )}

          {showEditor && (
            <>
              <h3 className="font-medium text-slate-900">Synliga överlagringar</h3>
              <p>
                På områdessidan visas färgade ytor för alla aktiva utcheckningar och fältredigeringar. Varje färg
                motsvarar en användare och visar vem som arbetar i området och när sessionen
                skapades. Det hjälper teamet undvika parallella ändringar i samma del av kartan.
              </p>
            </>
          )}

          {showAdmin && (
            <>
              <h3 className="font-medium text-slate-900">Administratör</h3>
              <HelpList
                items={[
                  "Avbryt utcheckning eller fältredigering (tvinga avbryt) med valfri anledning om arbetet behöver stoppas. Ägaren kan själv avbryta så länge utcheckningen är aktiv och inget är incheckat",
                  "Godkänn incheckade fältredigeringar under Admin → Utcheckningar — granskningen visar jämförelsekarta med röd/gul/grön markering av ändringarna",
                  "Bekräfta och integrera när diffen är klar — du behöver inte vänta på att ägaren bekräftat först",
                  "Bekräfta granskning (kryssruta) innan integration genomförs",
                  "Vid full uppladdning av hel karta blockeras uppladdning vid aktiva utcheckningar och fältredigeringar — admin kan bekräfta undantag. En manuell uppladdning efter utcheckningen gör att incheckningen inte kan integreras",
                ]}
              />
            </>
          )}

          {showEditor && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
              Ladda inte upp en hel karta (.ocd) medan aktiva utcheckningar pågår — systemet blockerar
              det för redaktörer. Administratörer kan ladda upp efter explicit bekräftelse.
            </p>
          )}

          <h3 className="font-medium text-slate-900">Påminnelser</h3>
          <p>
            Om en utcheckning är aktiv längre än angivet antal dagar (standard 7, konfigurerbart
            under Admin → Inställningar) får utcheckningsägaren ett påminnelsemail. Påminnelsen
            upprepas med angivet intervall tills ärendet är hanterat. Admin får påminnelse om
            utcheckningar som väntar på integration.
          </p>
          <HelpProcessDiagram
            title="Status — utcheckning"
            chart={checkoutFlow}
            caption="ACTIVE → incheckad → väntar på admin → integrerad (ny version). Ägaren eller admin kan avbryta från ACTIVE."
          />
          {showEditor && (
            <HelpProcessDiagram title="Steg för steg — checka ut och in" chart={checkoutSteps} />
          )}
        </HelpSection>

        <HelpSection id="faltredigering" title="Fältredigering">
          <p>
            Med <strong>Fältredigering</strong> redigerar du kartobjekt direkt i webbläsaren —
            utan OCAD. Du reserverar ett delområde (max 1 km²), ändrar, raderar eller lägger till
            objekt, och checkar in så att en administratör kan godkänna ändringarna till en ny
            kartversion.
          </p>
          <p>
            Se även{" "}
            <a href="/produkt/faltredigering" className="link-primary">
              produktbladet för Fältredigering
            </a>{" "}
            (säljande översikt med skärmdumpar från programmet — att dela eller skriva ut).
          </p>
          <p>
            Fältredigering är separat från både{" "}
            <a href="#checkout" className="link-primary">
              OCAD-utcheckning
            </a>{" "}
            och{" "}
            <a href="#kartforslag" className="link-primary">
              Kartförslag
            </a>
            . Aktiva sessioner syns i listan «Aktiva utcheckningar» och som färgade ytor under
            «Utcheckningsområden på kartan».
          </p>

          <h3 className="font-medium text-slate-900">Behörighet</h3>
          <HelpList
            items={[
              "Administratörer har alltid tillgång",
              "Läsare och redaktörer behöver rättigheten «Fältredigering» (Admin → Användare → Redigera)",
              "Öppna via knappen «Fältredigering» på områdessidan",
            ]}
          />

          <h3 className="font-medium text-slate-900">Starta och fortsätta</h3>
          <HelpList
            items={[
              "Rita en polygon kring området (max 1 km²) — bara det området laddas i editorn",
              "Startar i Panorera — byt till Polygon när du ska rita området",
              "Kartvyn anpassas till utcheckningen — «Hela kartan» visar området utan stora vita marginaler",
              "Utcheckat område markeras med röd begränsningslinje (ingen fyllnadsyta)",
              "Lämna och fortsätt senare via «Fortsätt» i Aktiva utcheckningar eller på fältredigeringssidan",
              "Administratör kan avbryta sessioner från områdessidan — samma som vanliga utcheckningar",
            ]}
          />

          <h3 className="font-medium text-slate-900">Navigera och rita</h3>
          <HelpList
            items={[
              "Startar i Navigera (panorera/zooma) — byt till Rita när du ska redigera",
              "Verktyg som flytande ikoner på kartan: punkt → linje → yta → radera → GPS (GPS aktiveras efter linje/yta + vald symbol)",
              "Välj linje eller yta och symbol först — därefter «GPS-spår» för att rita medan du går (samma minimiavstånd mellan brytpunkter som i kartförslag)",
              "Punktsymboler placeras alltid genom att klicka på kartan — GPS-spår gäller bara linje och yta",
              "Klicka linje- eller ytaverktyget igen för att växla vanlig → frihand (F) → ellips (E) → cirkel (C) → rektangel (R) → Bézier (B) → vanlig",
              "Aktivt läge visas med stor bokstav (F/E/C/R/B) bakom verktygsikonen",
              "Rektangelritning: dra längsta sidan, sedan vinkelrätt; streckad förhandsvisning; klicka för att avsluta",
              "Cirkel: dra diametern från kant till kant, släpp för att skapa (som i OCAD)",
              "Ellips: dra längsta axeln, släpp, sedan kortare axeln vinkelrätt genom centrum och släpp",
              "När du ritar linje/yta: «Klar» (bock) och «Avbryt ritning» (kryss) i kartmenyn — Klar visar antal brytpunkter",
              "Ångra upp till 10 steg via knappen under Navigera eller Ctrl/Cmd+Z",
              "«Min position» och «GPS-spår» fungerar på georefererade kartor — spela in stigar med telefonens GPS",
              "Kartans höjd är stabil i mobil — den hoppar inte när adressfältet visas eller döljs vid scroll",
            ]}
          />

          <h3 className="font-medium text-slate-900">Välj och redigera objekt</h3>
          <HelpList
            items={[
              "Tryck på objekt för att markera; vid överlapp håll kvar — nästa objekt markeras varje sekund",
              "Flytta fingret för att avbryta bläddringen (t.ex. för att dra en brytpunkt)",
              "Klicka ett befintligt kartobjekt när du skapar nytt — då kopieras dess symbol",
              "Nya och ändrade objekt visas med riktig OCAD-symbol i editorn",
              "Favoritsymboler per geometrityp — sparas på ditt konto och föreslås först i listan",
              "Symbolväljaren nere på kartan är kompakt och lämnar plats för ritverktygen till höger",
              "Symbolväljaren visar OCAD-ikoner och färger (som i teckenförklaringen) plus sökfält",
              "I mobilen öppnas tangentbordet först när du trycker i sökfältet — inte automatiskt när du öppnar symbollistan",
            ]}
          />

          <h3 className="font-medium text-slate-900">Brytpunkter</h3>
          <HelpList
            items={[
              "Visning: X vid första punkten, punkt i mitten, fyrkant vid sista — mindre och halvtransparenta",
              "Markörerna (brytpunkter, GPS-punkter, snäpp) behåller samma storlek på skärmen oavsett utsnittets storlek — kartans OCAD-symboler skalas som tidigare",
              "Lägg till normal (cirkel), hörn (kvadrat) eller streck (romb); radera; växla typ normal → streck → hörn",
              "Håll inne lägg till-ikonen för att ändra alla brytpunkter till den typen",
              "Hörn visas som kvadrat och streck som romb på kartan",
            ]}
          />

          <h3 className="font-medium text-slate-900">Snappning</h3>
          <p>
            Slå på snappning och ange tolerans i meter. Brytpunkter fästs då bara mot objekt med
            samma symbol som du ritar eller flyttar (t.ex. höjdkurva mot höjdkurva). När du ritar
            kan du även snappa mot startpunkten på det objekt du håller på att skapa.
          </p>

          <h3 className="font-medium text-slate-900">CAD-verktyg</h3>
          <HelpList
            items={[
              "Ikoner: byt symbol, mät, vänd riktning, förenkla, mjuka hörn, Bézier — papperskorgen (radera objekt) sist",
              "Klipp: klipp linje (klick delar, dra tar bort bit), dela yta med klipplinje kant→kant, klipp hål i yta",
              "Sammanfoga: markera flera objekt med samma symbol — linjer med nära ändpunkter eller överlappande ytor — sedan Tillämpa",
              "Fyll / kant / duplicera: välj symbol — samma typ kopierar, yta+linje = kant, linje+yta = fyll; kryssa i «Använd hål» för hål",
              "Fyll yta (i CAD-verktyg): välj ytsymbol, aktivera verktyget och klicka i tomt omslutet område — den nya ytan får brytpunkterna från de begränsande objekten (och skärningar där de möts); objekt inuti blir hål. Konturer, nordlinjer och banor ignoreras. Om området inte är omslutet visas ett meddelande",
              "Förenkla: buffert ± meter — tar bort brytpunkter på nästan rak linje; ny punkt där linjen tangerar kanten",
              "Bézier: dra kontrollpunkterna P1/P2 för att forma kurvan, sedan «Tillämpa kurva»",
              "Frihand: klicka linje/yta tills F visas — tryck och dra; klicka igen eller «Klar» avslutar. Utjämning 1–3 under snappning",
              "Cirkel (C) / ellips (E): klicka linje/yta tills C eller E visas — cirkel: dra diameter och släpp; ellips: längsta axel sedan kortare axel",
              "Rita ny Bézier: klicka linje-/ytaverktyget tills B visas — tryck-håll på brytpunkt, dra radien/tangenten, släpp; upprepa vid varje brytpunkt (hjälplinjen förhandsvisar kurvan)",
            ]}
          />

          <h3 className="font-medium text-slate-900">Spara och checka in</h3>
          <HelpList
            items={[
              "Ritverktyget (punkt/linje/yta) ligger kvar efter att du ritat — byt till «Välj / redigera» när du vill ändra brytpunkter eller använda CAD",
              "Nya objekt du ritat kan markeras med välj-verktyget och redigeras vidare (brytpunkter, CAD)",
              "Ändringar sparas lokalt i webbläsaren tills du checkar in — en kort toast visas uppe på kartan",
              "Vid nätverksfel behålls arbetet lokalt",
              "«Checka in» visar en sammanfattning — därefter väntar admin-godkännande med jämförelsekarta innan ny version skapas",
              "Avslutade fältredigeringar ingår i utcheckningshistoriken",
            ]}
          />

          {showAdmin && (
            <>
              <h3 className="font-medium text-slate-900">Administratör</h3>
              <HelpList
                items={[
                  "Tilldela rättigheten under Admin → Användare → Redigera",
                  "Godkänn incheckade fältredigeringar under Admin → Utcheckningar — jämförelsekartan visar raderade (rött), ändrade (gult) och nya (grönt) objekt",
                  "Avbryt aktiva sessioner från områdessidan vid behov",
                ]}
              />
            </>
          )}

          <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700">
            Fältredigering skapar en ny kartversion först efter admin-godkännande — samma
            publiceringssteg som efter OCAD-utcheckning gäller innan läsare ser ändringarna.
          </p>
          <HelpProcessDiagram title="Flöde — fältredigering" chart={fieldEditFlow} />
        </HelpSection>

        <HelpSection id="bana" title="Lägg bana">
          <p>
            Med <strong>Lägg bana</strong> planerar du orienteringsbanor ovanpå kartans{" "}
            <strong>publicerade</strong> version. Banor sparas separat och påverkar aldrig själva
            kartfilen — de är overlay-lager som kan delas med andra användare.
          </p>
          <p>
            Öppna banredigeraren via knappen <strong>Lägg bana</strong> (eller{" "}
            <strong>Banor (antal)</strong> om banor redan finns) uppe till höger på områdessidan,
            eller gå direkt till <code className="rounded bg-slate-100 px-1">/maps/[slug]/bana</code>.
          </p>
          <p>
            Kartan i banredigeraren använder karttiles för smidig zoom och panorering även på
            stora kartor. Första gången en version öppnas kan tiles byggas en kort stund.
          </p>

          <h3 className="font-medium text-slate-900">IOF-symboler 701–709</h3>
          <p>
            Banor ritas med IOF:s banplaneringssymboler (magenta/lila) enligt ISOM. Tillgängliga
            symboler i redigeraren:
          </p>
          <HelpList
            items={[
              "701 Start — triangel (punkt); ligger på kartans kontrollager, klickas först när du ritar banan",
              "703 Kontroll — cirkel (punkt); får kod 31, 32 … och ligger på kartans kontrollager, gemensamt för alla banor",
              "704 Kontrollnummer — text vid cirkeln; visar koden tills kontrollen ingår i banan, därefter besöksnummer (1, 2/7 …)",
              "705 Banlinje — linje",
              "706 Mål — dubbelcirkel (punkt); ligger på kartans kontrollager, klicka på målet för att avsluta banan",
              "707 Markerad sträcka — streckad linje",
              "709 Förbudsområde — yta med skraffering",
            ]}
          />

          <h3 className="font-medium text-slate-900">Rita och redigera</h3>
          <HelpList
            items={[
              "Panorera — dra kartan. Zooma med +/−, mushjul eller nyp",
              "Rita — välj symbol i panelen till höger och klicka ut start, kontroller och mål (och ev. andra symboler)",
              "Rita bana — klicka först på starten, sedan på de kontroller som ska ingå, och avsluta med mål. Samma kontroll får ingå flera gånger",
              "Ångra sista tar bort det senaste besöket utan att radera cirkeln",
              "Punkt — klicka på kartan",
              "Linje — klicka punkter, dubbelklicka eller Avsluta linje",
              "Yta — klicka hörn, dubbelklicka nära start eller Avsluta yta",
              "Text — klicka och skriv i dialogrutan",
              "Flytta — dra valt objekt; vid kontroll (703) följer kontrollnumret (704) med",
              "Flytta kontrollnummer (704) separat via verktyget Flytta eller knappen nr i kontrollistan",
              "Klipp — klicka på kontrollcirkel eller bansträcka mellan kontrollerna (eller manuell linje 705/707) för att skapa en lucka så kartsymboler under syns; klicka igen för att ta bort",
              "Luckan öppnas där du klickar och snäpps bara mot en kartsymbol som ligger nära klicket",
              "Lucka nära sträckans slut vid en kontroll påverkar inkommande sträcka; lucka närmare föregående kontroll påverkar utgående sträcka",
              "Radera — tar bort symbolen från kontrollagret (start, kontroll eller mål). Du kan också välja objekt och trycka Radera",
            ]}
          />

          <h3 className="font-medium text-slate-900">Kontrollista och banlängd</h3>
          <p>
            Kontrollistan visar banan i besöksordning: start, kontroller som <strong>1 · 31</strong>{" "}
            (besöksnummer och kod) och mål. Kontroller som är utlagda men inte ingår i banan listas
            under <strong>Oanvända</strong>. Banlängd beräknas längs banans sträckor. Klicka på en
            punkt i listan för att zooma in på den. Krysset tar bort ett besök från banan men lämnar
            cirkeln kvar.
          </p>
          <p>
            Start, mål och kontroller med kod 31 och uppåt är ett{" "}
            <strong>kontrollager på kartan</strong>, inte en del av en enskild bana. De syns
            därför när du öppnar eller skapar nästa bana. Banordningen (vilka du klickar i Rita
            bana) är däremot unik per bana.
          </p>

          <h3 className="font-medium text-slate-900">Spara och dela</h3>
          <HelpList
            items={[
              "Ge banan ett namn och klicka Spara",
              "Nya banor är privata som standard — kryssa i Gör publik för att dela med alla",
              "Privata banor syns bara för dig; publika banor kan öppnas av alla godkända användare",
              "Öppna befintlig bana via listan Öppna bana… eller från banlistan på områdessidan",
              "Ny bana — startar om banordningen men behåller kontrollagret (start, 31, 32 … och mål). Besöksnumren 1, 2, 3 … försvinner",
              "Radera bana — tar bort banan men inte start, kontroller och mål på kartan (ägare eller administratör)",
            ]}
          />

          <h3 className="font-medium text-slate-900">Skuggbana</h3>
          <p>
            Välj en annan sparad bana som <strong>skuggbana</strong> i rullgardinsmenyn. Den visas
            halvtransparent ovanpå din aktiva bana så att du kan jämföra två banor visuellt utan att
            ändra någon av dem.
          </p>

          <h3 className="font-medium text-slate-900">PDF-export</h3>
          <p>
            Efter att banan sparats kan du exportera den som PDF längst ned i banredigeraren:
          </p>
          <HelpList
            items={[
              "Välj vilken bana som ska exporteras",
              "Välj pappersformat: A4 eller A3",
              "Välj orientering: stående eller liggande",
              "Välj skala (t.ex. 1:10 000, 1:7 500, 1:5 000)",
              "Utskriftsområdet centreras automatiskt på den valda banans utbredning",
              "Bakgrundskartan ritas i utskriftsupplösning, så sjöar, myrar och konturer blir skarpa",
              "En spinner visar var i exporten du är, till exempel «Ritar kartan» och «Ritar banan»",
              "PDF roteras enligt Admin → Inställningar (standard +7° IOF), inklusive yt-raster och struktursymboler",
              "Kontrollsiffror och övrig karttext följer med, och bannamn plus banlängd skrivs nederst till vänster i magenta",
              "Luckor i cirklar och sträckor följer med i PDF:en",
            ]}
          />
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700">
            Banor påverkar aldrig kartfilens versioner. Banläggning använder alltid den publicerade
            kartversionen — även om en nyare opublicerad version finns. När kartan publiceras med
            större ändringar bör du kontrollera att befintliga banor fortfarande stämmer.
          </p>

          {!showEditor && (
            <p>
              Som läsare kan du skapa och redigera egna banor, men inte andras privata banor.
              Publika banor kan du öppna och kopiera som underlag för egna banor.
            </p>
          )}
          <HelpProcessDiagram title="Flöde — lägg bana" chart={courseFlow} />
        </HelpSection>

        <HelpSection id="kartforslag" title="Kartförslag">
          <p>
            Med <strong>Kartförslag</strong> kan alla godkända användare markera och beskriva
            terrängändringar på <strong>publicerade</strong> kartversioner — utan att röra
            kartfilen. Förslagen granskas av redaktörer och kan kopplas till utcheckning vid behov.
          </p>
          <HelpList
            items={[
              "Öppna en publicerad version via Visa karta och klicka Föreslå ändring",
              "Välj ritverktyg som ikoner till höger på kartan (samma ikoner och ordning som i fältredigering): punkt, linje, polygon, rektangel eller «Radera objektet» (rött X — pekar ut var något ska tas bort; beskriv vad i kommentaren)",
              "«Min position» zooma till skala 1:50 och panorera till dig var 10:e sekund tills du stoppar GPS",
              "«GPS-spår» finns som ikon i ritverktygsraden till höger (efter radera) — spelar in en linje med telefonens GPS (kräver georefererad karta)",
              "Under spårning zoomas kartan till skala 1:50 och följer din position var 10:e sekund",
              "GPS-spår filtreras (minst ca 4 m mellan punkter) och förenklas automatiskt innan linjen sparas",
              "Orimliga GPS-hopp filtreras bort och accepterade punkter utjämnas vid sämre mottagning — antal filtrerade hopp visas efter «Sluta spåra»",
              "Kartan startar i «Navigera» — välj ett ritverktyg till höger för att aktivera «Rita» och börja markera",
              "Kartan i utcheckning och kartförslag använder tiles (snabbare zoom/pan på stora kartor); första öppningen kan bygga tiles i bakgrunden med progress (rutor kvar)",
              "Växla «Rita» / «Navigera» via ikonerna till höger — i Navigera kan du dra och nypa utan att rita; i Rita zoomar två fingrar utan att skapa markering",
              "Klicka «Lägg till ändring» på kartan när markeringen är klar — längst ned på mobil, uppe till höger på större skärm; punkt, radera och rektangel aktiveras direkt efter klick/drag",
              "Varje markering numreras (1, 2, 3 …) på kartan — inte kategorinamn",
              "Lägg till flera markeringar innan du skickar in",
              "Klicka «Skicka in kartförslag» på kartan när du är klar — längst ned på mobil, uppe till höger på större skärm — då fyller du i kategori, platsnoggrannhet och beskrivning i dialogen («Tillbaka» finns överst till höger och längst ned)",
              "Beskrivningen förfylls med en rad per markering (punkt, linje eller yta) — skriv vidare på varje rad",
              "Öppna «Infoga symbol för markering» under beskrivningen (ihopfälld som standard) — välj aktiv markering och symbolnamn; raden behålls (t.ex. «1. Punkt — Sten»); sökfältet ligger överst, listan är vertikal, sorterad efter hur ofta symbolen används på kartan, filtreras efter punkt/linje/yta (vid «Punkt (radera)» visas alla typer) och grupperas under kartlager («Visa alla» vid många symboler)",
              "«Tala» vid beskrivningen (i webbläsare som stödjer det) låter dig säga ett symbolnamn — det matchas mot kartans symboler och infogas på aktiv markering; «Rensa» tömmer beskrivningsrutan",
              "I dialogen: «Ta foto» öppnar kameran på mobil (direktfoto), «Välj bild» plockar från albumet",
              "Skicka-sektionen ovanför kartan visar antal tillagda ändringar innan du skickar",
              "Öppna och pågående förslag från alla versioner visas på områdessidans karta (underlag: senaste publicerade version) — klicka markeringen eller ett förslag i listan",
              "På detaljsidan zoomas kartan automatiskt till markeringen; «Zooma till markering» finns kvar om du vill fokusera om",
              "Växla «Visa kartförslag» i kartvyn för att dölja lagret",
              "Redaktörer markerar som Pågår, Införd eller Avvisad och kan koppla utcheckning",
              "Vid Pågår, Införd eller Avvisad visas vem som satte statusen och när (detaljsida och lista)",
              "Du kan redigera egna öppna förslag (text och markering) via Redigera på detaljsidan",
              "Förslag gäller den version du markerade — vid ny publicerad version visas «Gäller version N»",
              "Exportera PDF med alla öppna och pågående förslag via knappen i listan (text, foto och kartutklipp per förslag)",
              "Kartutklipp i PDF-rapporten visar minst 200×200 meter med tydligt markerade linjer och punkter",
            ]}
          />
          <p className="rounded-lg border border-[#FD3DB5]/30 bg-[#FD3DB5]/10 px-4 py-3 text-[#9D0066]">
            Kartförslag är <strong>förslag</strong>, inte en del av kartan. Terräng ändras fortfarande
            via utcheckning och OCAD-redigering.
          </p>
          <HelpProcessDiagram title="Status — kartförslag" chart={suggestionFlow} />
          <HelpProcessDiagram title="Steg för steg — skicka in kartförslag" chart={suggestionSubmit} />
        </HelpSection>

        <HelpSection id="publicering" title="Publicering">
          <p>
            Nya versioner är <strong>opublicerade</strong> som standard. Det innebär att läsare inte
            kan se, ladda ner eller jämföra dem förrän en redaktör eller administratör publicerar
            dem.
          </p>
          {showEditor ? (
            <HelpList
              items={[
                "Endast en version kan vara publicerad åt gången per område",
                "Gul statusbanner ligger överst på områdessidan när kartförslag väntar, senaste version inte är publicerad eller det finns utcheckade områden — med uppdelning per versionsnummer för kartförslag; under den visas den publicerade kartan",
                "Under Kartförslag anges vilken version som är publicerad för läsare",
                "Kryssa i Publicerad i versionshistoriken för att göra versionen synlig för läsare — tidigare publicerad version avpubliceras då automatiskt",
                "Versioner med parsningsfel kan inte publiceras",
                "Markera Rek. för intern rekommenderad version (valfritt komplement till publicering)",
                "Avmarkera för att dölja versionen igen",
                "Publicera först när kartan är granskad och klar att delas",
              ]}
            />
          ) : (
            <p>
              Om du inte ser den senaste versionen kan det bero på att den ännu inte publicerats.
              Kontakta en redaktör i klubben.
            </p>
          )}
          {showEditor && (
            <HelpProcessDiagram title="Flöde — publicera version" chart={publishFlow} />
          )}
        </HelpSection>

        <HelpSection id="jamfor" title="Jämföra versioner">
          <p>
            Jämförelsen visar skillnader mellan två versioner: tillagda, borttagna och ändrade
            kartobjekt. Du når jämförelsen via <strong>Jämför versioner</strong> under
            versionslistan (välj två valfria versioner), via knappen <strong>Jämför</strong> i
            tabellen, eller automatiskt efter uppladdning.
          </p>

          <h3 className="font-medium text-slate-900">Färgkoder</h3>
          <HelpList
            items={[
              "Grön — tillagda objekt",
              "Röd — borttagna objekt",
              "Gul/amber — ändrade objekt",
            ]}
          />

          <h3 className="font-medium text-slate-900">Kartvyer</h3>
          <HelpList
            items={[
              "Jämför — före och efter sida vid sida med ett vertikalt skjutreglage (samma zoom och panorama). Dra linjen, även på pekskärm. Framhäv-reglaget i verktygsraden tonar ner Före eller Efter så du kan lyfta fram den karta du vill se",
              "Hela kartan — senaste versionen",
              "Nya objekt — endast tillagda",
              "Raderade objekt — endast borttagna",
              "Ändrade objekt — endast ändrade",
            ]}
          />
          <p>
            Klicka på kartan eller i ändringslistan för att zooma in på ett objekt och se
            symbolnummer, typ och position.
          </p>

          <h3 className="font-medium text-slate-900">Detaljerade ändringar</h3>
          <p>
            Fliken visar ändringar med filter (alla/tillagda/borttagna/ändrade) och sökning på
            symbol, namn eller text. Listan pagineras (200 per sida). Fliken{" "}
            <strong>Ändringar per symbol</strong> summerar antal per symboltyp. Kartlagren
            (tillagd/borttagen/ändrad) inkluderar alla objekt även om changelistan sparas med tak
            (standard 50 000; miljövariabel <code>DIFF_MAX_STORED_CHANGES</code>).
          </p>

          <h3 className="font-medium text-slate-900">Hur objekt matchas</h3>
          <p>
            Systemet försöker först para ihop objekt med samma OCAD objectIndex (samma objekt i
            filen), och matchar därefter kvarvarande objekt efter position inom 2 meter. Linjer
            räknas som oförändrade om vertex ligger nära nog (Hausdorff-avstånd); små
            justeringar missas inte längre som falska ändringar. Om två objekt bytt plats
            (samma positioner men ombytt innehåll) markeras båda som ändrade.
          </p>

          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
            Medan jämförelsen körs visas en spinner, förfluten tid och vilken etapp som pågår:{" "}
            <strong>Läser kartfiler</strong> → <strong>Beräknar skillnader</strong> →{" "}
            <strong>Skapar kartlager</strong>. Första gången kan stora kartfiler ta några minuter;
            resultatet sparas sedan så att nästa jämförelse av samma versioner går direkt. Om något
            går fel, använd «Uppdatera / försök igen» som räknar om från början.
          </p>
          <HelpProcessDiagram title="Flöde — jämföra versioner" chart={compareFlow} />
        </HelpSection>

        <HelpSection id="verifiera" title="Verifiera">
          <p>
            Sidan <Link href="/verifiera" className="link-primary">Verifiera</Link> låter dig
            jämföra två .ocd-filer <strong>tillfälligt</strong> utan att spara dem som version i
            systemet. Använd det när du vill kontrollera ändringar innan du laddar upp.
          </p>
          <HelpList
            items={[
              "Välj två OCAD-filer och starta jämförelsen",
              "Samma diff-vy som vid versionsjämförelse: kartlager, ändringslista och per symbol",
              "Filerna sparas inte — inget sparas i versionshistoriken",
              "Export till PDF/OCD finns inte i Verifiera",
            ]}
          />
          <HelpProcessDiagram title="Flöde — verifiera" chart={verifyFlow} />
        </HelpSection>

        <HelpSection id="kartvy" title="Visa karta och export">
          <p>
            <strong>Visa karta</strong> öppnar en interaktiv kartvy med zoom och panorering. Kartan
            autoanpassas till hela kartans utbredning vid öppning (<strong>Hela kartan</strong>).
            Du kan klicka på objekt i jämförelsevyer för att se detaljer. Stora filer (t.ex. Mora
            Väst) kan ta 5–10 sekunder att visa första gången.
          </p>

          <h3 className="font-medium text-slate-900">Zoom och navigering</h3>
          <HelpList
            items={[
              "Knapparna + och − zoomar in respektive ut med 50 % per klick",
              "Mushjul zoomar också i 50 %-steg",
              "Skalan i verktygsraden visar nominal kartskala (t.ex. 1:15 000 vid «Hela kartan») — zoom in ger finare skala (t.ex. 1:7 500)",
              "Max inzoom motsvarar skala 1:50 (kartfilens skala delat med zoomnivån)",
              "Hela kartan — återställer vyn så att hela kartan syns",
              "Dra i kartan för att panorera",
            ]}
          />

          <h3 className="font-medium text-slate-900">Lager</h3>
          <p>
            Under kartan finns panelen <strong>Lager</strong> (kartvy och diff). Den är{" "}
            <strong>ihopfälld som standard</strong> — klicka på raden «Lager» för att visa
            sökning och kryssrutor. Synlighet följer OCAD-filens lagerinställningar — lager som är
            dolda i filen (<code>v=0</code> i symbolträdet) startar avstängda och kan markeras som{" "}
            <em>(dolt)</em>. Saknas synlighetsflagga i filen antas lagret vara synligt, som i OCAD.
            Använd sök i lagerpanelen (t.ex. <strong>301.004</strong>) och kryssa i lagret om något
            saknas.
          </p>

          <h3 className="font-medium text-slate-900">Min position (GPS)</h3>
          <p>
            I kartvyn (även under «Föreslå kartändringar») finns knappen{" "}
            <strong>Min position</strong> om kartan är georefererad och din enhet stödjer GPS. Ett
            fast sikte (crosshair) visar var du befinner dig — siktet behåller samma storlek på
            skärmen oavsett zoomnivå. När GPS är på zoomas kartan till skala 1:50 och panoreras till
            din position var 10:e sekund tills du trycker <strong>Stoppa GPS</strong>. Statusraden
            visar positionsnoggrannhet; vid sämre mottagning (över ca 20 m) visas{" "}
            <strong>Osäker</strong> i rött och GPS-markeringen blir röd.{" "}
            <strong>Panorera hit</strong> centrerar manuellt i samma skala.
          </p>
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700">
            GPS kräver georefererad karta och fungerar bäst utomhus med bra mottagning. Om kartan
            saknar georeferering visas ett felmeddelande.
          </p>

          <h3 className="font-medium text-slate-900">Öppna i nytt fönster</h3>
          <p>
            Knappen <strong>Öppna i nytt fönster</strong> i versionshistoriken öppnar kartvyn i ett
            separat fönster utan sidhuvud och navigation — bra för presentation, fältarbete eller
            arbete på en second skärm. GPS och export fungerar även i helskärmsvyn.
          </p>
          <p>
            Helskärmsvyn använder karttiles för snabb zoom och panorering på stora kartor. PDF- och
            GeoTIFF-export ritas från kartfilen i utskriftsupplösning för det utsnitt du valt, så sjöar,
            myrar och övriga ytor följer med i den skala och det format du valt. Vid Mapper (.omap)-export
            kan knappen visa «Förbereder export…» en kort stund medan kartan läses in. Behöver du visa
            eller dölja kartlager gör du det i standardvyn för versionen.
          </p>

          <h3 className="font-medium text-slate-900">Exportera utsnitt</h3>
          <p>
            I kartvyn (ej i Verifiera) kan du exportera ett valt område via knappen{" "}
            <strong>Exportera</strong>:
          </p>
          <HelpList
            items={[
              "Välj skala: 1:10 000, 1:7 500 eller 1:5 000 — den valda skalan skrivs ut längst ner till vänster i PDF:en",
              "Välj pappersformat: A4 eller A3",
              "Välj orientering: stående eller liggande",
              "Välj utdataformat: PDF, OCAD (.ocd), OpenOrienteering Mapper (.omap) eller GeoTIFF (.tif)",
              "PDF och GeoTIFF ritas från kartfilen i utskriftsupplösning (sjöar, myrar och övriga ytor följer med); Mapper (.omap) kan visa «Förbereder export…» medan kartan läses in",
              "PDF och GeoTIFF roteras enligt Admin → Inställningar (standard +7° IOF) — inklusive yt-raster och struktursymboler",
              "Kryssruta «Exportera endast kartförslag»: PDF och GeoTIFF ritar förslagen ovanpå kartan; OCD exporterar enbart markeringarna (inte grundkartan)",
              "Mapper (.omap): native fil för OpenOrienteering Mapper — objekt i utsnittet, färger och förenklade symboler; georeferering följer med när kartan har EPSG",
              "GeoTIFF sparas med kartans projicerade koordinatsystem (EPSG) — kräver georefererad karta",
              "OCD med kartförslag under Visa karta: symboler väljs automatiskt från kartan — exportfilen innehåller bara förslagens objekt (OCAD 12/2018), inte grundkartan",
              "Under Föreslå ändringar öppnas dialogen «Symboler för kartförslag» så du kan välja symbol för punkt, linje och yta innan OCD-export",
              "Exporterad OCD-fil ska öppnas normalt i OCAD; om du får internt fel vid öppning, exportera igen efter senaste uppdateringen",
              ".omap-filer öppnas i OpenOrienteering Mapper 0.9.6 eller senare",
              "Dra exportramen på kartan till önskat utsnitt innan du exporterar",
              "Under exporten visas en förloppsindikator (läser kartfilen, ritar kartan, roterar, skapar PDF)",
            ]}
          />
          <HelpProcessDiagram title="Flöde — visa karta och export" chart={mapViewExport} />
        </HelpSection>

        <HelpSection id="feedback" title="Feedback om tjänsten">
          <p>
            Buggar och förbättringsförslag om <strong>kartor.ifkmora.se</strong> hanteras separat
            från kartförslag (som gäller terräng på kartan).
          </p>
          <HelpList
            items={[
              "Rapportera bugg — fel i tjänsten, med valfria steg för att återskapa",
              "Förbättringsförslag — idéer om nya funktioner; andra kan rösta med tumme upp",
              "Admin kvitterar när buggen är fixad eller förslaget byggts/avvisats",
            ]}
          />
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/hjalp/buggar" className="link-primary">
              Rapportera bugg →
            </Link>
            <Link href="/hjalp/forbattringar" className="link-primary">
              Förbättringsförslag →
            </Link>
          </div>
        </HelpSection>

        {showAdmin && (
          <HelpSection id="admin" title="Administration">
            <p>
              Administratörer hanterar systemet via flikarna{" "}
              <Link href="/admin/users" className="link-primary">Användare</Link>,{" "}
              <Link href="/admin/checkouts" className="link-primary">Utcheckningar</Link>,{" "}
              <Link href="/admin/dubbletter" className="link-primary">Dubbletter</Link>,{" "}
              <Link href="/admin/lagring" className="link-primary">Lagring</Link>,{" "}
              <Link href="/admin/loggning" className="link-primary">Loggning</Link>,{" "}
              <Link href="/admin/feedback" className="link-primary">Feedback</Link> och{" "}
              <Link href="/admin/settings" className="link-primary">Inställningar</Link>.
            </p>

            <h3 className="font-medium text-slate-900">Utcheckningar</h3>
            <p>
              På <Link href="/admin/checkouts" className="link-primary">/admin/checkouts</Link>{" "}
              ser du utcheckningar som väntar på admin-integration efter att redaktören bekräftat diff.
            </p>
            <p className="mt-2">
              Om <strong>Bekräfta och integrera</strong> misslyckas visar felrutan vilket steg som
              stoppade (t.ex. ladda filer, applicera ändringar, validera, ladda upp) plus tips.
              Kopiera gärna utchecknings-id från felrutan vid felsökning. Stora kartor kan ta längre
              tid — vänta tills sidan svarar. Om fel visas: ladda om sidan; ibland är integrationen
              redan klar trots felmeddelandet.
            </p>

            <h3 className="font-medium text-slate-900">Dubbletter</h3>
            <p>
              Nya kartversioner rensas automatiskt från extra identiska objekt när de sparas.
              På <Link href="/admin/dubbletter" className="link-primary">/admin/dubbletter</Link>{" "}
              kan du validera en äldre version: välj område och version och skanna efter exakta
              dubbletter (samma symbol, geometri och text). Resultatet visas på en karta med
              orangemarkörer och i en lista med antal, läge och objektindex. Kartan ligger på samma
              sida under rubriken «Dubbletter på kartan» — klicka knappen «Visa dubbletter på
              kartan» eller en markör/rad för att zooma.
            </p>
            <HelpList
              items={[
                "Exportera dubbletter — .ocd med bara objekten som ingår i dubblettgrupper",
                "Exportera unika — .ocd med objekt som inte är dubbletter",
                "Radera dubbletter — behåller lägst objektindex i varje grupp och skapar en ny opublicerad version (publicera i versionshistoriken om du vill)",
              ]}
            />

            <h3 className="font-medium text-slate-900">Användarhantering</h3>
            <p>
              På <Link href="/admin/users" className="link-primary">/admin/users</Link> hanterar du
              alla konton:
            </p>
            <HelpList
              items={[
                "Godkänn väntande konton och tilldela roll (läsare, redaktör eller administratör)",
                "Klubbmedlemmar som loggar in med Google får läsbehörighet direkt — byt roll här om de ska vara redaktör eller administratör",
                "Vid godkännande skickas e-post till användaren med behörighet och inloggningslänk",
                "Avvisa konton som inte ska få tillgång",
                "Skapa konton manuellt med e-post, namn, lösenord och roll",
                "Redigera befintliga användare (namn, e-post, roll)",
                "Fältredigering — ge läsare eller redaktör rätt att redigera kartan i webben (max 1 km²)",
                "Notis — prenumerera på e-post vid nya versioner och utcheckningshändelser (användare kan också styra detta i Min profil)",
                "Bifoga .ocd — få kartfilen som bilaga i notiser (kräver Notis; endast redaktör och administratör)",
                "Senaste inloggning visas i listan",
              ]}
            />

            <h3 className="font-medium text-slate-900">Lagring</h3>
            <p>
              Under <Link href="/admin/lagring" className="link-primary">Lagring</Link> ser du en
              dashboard med total lagring (MB), fördelning per område, uppladdningstrend per månad
              och detaljtabell med versioner, utcheckningsfiler och banor. Siffrorna baseras på
              registrerade .ocd-storlekar vid uppladdning.
            </p>

            <h3 className="font-medium text-slate-900">Loggning</h3>
            <p>
              <Link href="/admin/loggning" className="link-primary">Loggning</Link> visar
              händelser i systemet: inloggningar, uppladdningar, utcheckningar, incheckningar,
              e-postutskick med bifogad fil (och mottagare) med mera. De senaste 50 händelserna
              visas först — klicka <strong>Visa alla</strong> för att fälla ut resten. Filtrera på
              användare eller «System» och sortera på namn, aktivitet eller datum.
            </p>

            <h3 className="font-medium text-slate-900">E-postinställningar (SMTP)</h3>
            <p>
              Under <Link href="/admin/settings" className="link-primary">Inställningar</Link>{" "}
              konfigureras kartexport och SMTP för systemets e-postnotiser:
            </p>
            <HelpList
              items={[
                "Kartexport — rotation i grader (medurs) för PDF och GeoTIFF; standard +7° enligt IOF",
                "Max yta per utcheckning (km²) — 0 betyder ingen gräns",
                "SMTP-server och port (Gmail: smtp.gmail.com, port 587)",
                "Gmail-adress som avsändare och Google App-lösenord (krävs — vanligt lösenord fungerar inte)",
                "Admin-notis e-post — en eller flera mottagare (komma eller radbrytning); får alltid .ocd-bilaga vid versioner och incheckning",
                "Utcheckningspåminnelse (dagar) — första påminnelse efter så många dagars aktiv utcheckning",
                "Upprepa påminnelse (dagar) — ny påminnelse skickas med detta intervall tills ärendet är hanterat",
                "Skicka testmail — verifiera SMTP utan bilaga",
                "Skicka testmail med bifogad fil — verifiera att bilagor fungerar",
              ]}
            />
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
              Gmail kräver app-lösenord om tvåfaktorsautentisering är på. Fel «Application-specific
              password required» betyder att vanligt lösenord används. Hamnar mailet i skräppost?
              Markera som «Inte skräppost» och lägg till avsändaren i kontakter.
            </p>

            <h3 className="font-medium text-slate-900">E-postnotiser</h3>
            <p>När SMTP är konfigurerat skickas automatiskt e-post vid:</p>
            <HelpList
              items={[
                "Ny användarregistrering — till admin/prenumeranter",
                "Nytt kartförslag — till prenumeranter",
                "Kartförslag granskat — till skaparen (om notiser påslagna)",
                "Konto godkänt — till användaren med tilldelad behörighet",
                "Tillfälligt lösenord — till användare som begärt återställning",
                "Ny läsare via Google — när en klubbmedlem loggar in med Google och får läsbehörighet",
                "Ny kartversion uppladdad — med valfri .ocd-bilaga till berättigade mottagare",
                "Ny utcheckning skapad — till utcheckningsägare och prenumeranter",
                "Incheckning inskickad — med .ocd-bilaga till admin och prenumeranter med «Bifoga .ocd»",
                "Användare bekräftat integration — till prenumeranter",
                "Utcheckning integrerad — till utcheckningsägare och prenumeranter",
                "Utcheckning avbruten av admin eller av ägaren — till utcheckningsägare och prenumeranter",
                "Påminnelse om gammal utcheckning — till utcheckningsägare (och admin vid väntande integration); dagar och upprepning konfigureras under Inställningar",
              ]}
            />

            <h3 className="font-medium text-slate-900">Skapa och hantera områden</h3>
            <p>
              Endast administratörer kan skapa nya områden på startsidan. Välj typ (Orientering,
              Sprint, MTBO eller SkidO) redan vid skapandet. Redigera namn och typ, arkivera
              (döljer från startsidan) eller radera område via ikonerna bredvid titeln på områdessidan.
            </p>
            <HelpProcessDiagram title="Flöde — användarhantering" chart={adminUserFlow} />
            <HelpProcessDiagram title="Översikt — admin-flikar" chart={adminSystemFlow} />
            <HelpProcessDiagram
              title="Flöde — e-postnotiser"
              chart={notificationFlow}
              caption="Gäller när SMTP är konfigurerat och mottagaren har notiser aktiverade (utom obligatoriska admin-meddelanden)."
            />
          </HelpSection>
        )}

        <HelpSection id="faq" title="Vanliga frågor">
          <div className="space-y-6">
            <div>
              <h3 className="font-medium text-slate-900">Jag kan inte logga in</h3>
              <p className="mt-1">
                Kontot kan vänta på godkännande eller ha avvisats. Skapa konto om du saknar konto
                och kontakta klubbens administratör. Godkända konton kan logga in direkt. Klubbmedlemmar
                kan logga in med Google om e-posten eller namnet stämmer med Eventor. Har du
                glömt lösenordet, använd <strong>Glömt lösenord?</strong> på inloggningssidan.
                Efter många misslyckade försök kan inloggning tillfälligt blockeras — vänta en
                stund och försök igen.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Jag får inga e-postnotiser</h3>
              <p className="mt-1">
                SMTP måste vara konfigurerat under Admin → Inställningar med Gmail app-lösenord.
                Aktivera notiser under <strong>Min profil</strong> (klicka ditt namn i menyn) eller
                be administratören kryssa i Notis under Admin → Användare. .ocd-bilaga kan bara
                aktiveras för redaktörer och administratörer. Skicka testmail för att verifiera.
                Kontrollera skräppost och
                att utskick loggas under Admin → Loggning.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Var hittar jag release notes?</h3>
              <p className="mt-1">
                Scrolla till avsnittet{" "}
                <Link href="/hjalp/release-notes" className="link-primary">
                  Release notes
                </Link>{" "}
                — där listas nya funktioner med datum.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Vad är utcheckning?</h3>
              <p className="mt-1">
                Utcheckning låter redaktörer reservera ett kartområde, ladda ner en utcheckning .ocd,
                redigera i OCAD och checka in ändringarna för granskning. Andra ser ditt område som
                en färgad överlagring på kartan. Efter diff-granskning bekräftar du integrationen,
                och en administratör slår ihop ändringarna i en ny kartversion. Du kan avbryta
                din egen utcheckning innan du checkat in. Saknade symboler stoppar integrering.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Jag har en .ocd som aldrig checkades ut här</h3>
              <p className="mt-1">
                Använd <strong>Importera delkarta</strong> på områdessidan. Guiden matchar symboler,
                visar läge som en rutnätskontur (följer vikar bättre än en enkel omslutning) med en
                inre kärna och filtrerar bort kantklippta objekt samt objekt långt från
                utsnittet. Kartan i guiden går att zooma och panorera, och den ligger kvar under
                markeringarna i stegen Kanter och Ändringar så att du ser vad varje markerat objekt
                är: linjer och ytor ritas med sin egen form, punktobjekt som ihålig ring. Ett objekt på stora kartan
                raderas bara om hela objektet ligger i delkartans inre kärna, alltså minst 60 m in
                från delkartans innehåll.                 Skyddszonen, objekt som går över kanten och tomrum där
                delkartan inte ritat något behålls alltid — där går det inte att skilja «borttaget
                av redigeraren» från «täcks inte av utsnittet». Blir någon enstaka ändring ändå fel
                kan du kryssa bort den i listan i steg 5; då lämnas objektet orört.
                Därefter granskar du diffen som vid vanlig incheckning, och admin integrerar.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Analysen i Importera delkarta tar lång tid</h3>
              <p className="mt-1">
                Det är normalt för stora kartor. En spinner visar aktuellt steg (ladda upp, parsa
                OCAD-filer, bygga polygon, jämföra objekt) och förfluten tid. Låt fliken vara öppen
                tills analysen är klar — sidan uppdateras automatiskt.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Kartbilden i Importera delkarta laddas inte</h3>
              <p className="mt-1">
                Guiden visar samma karta som områdessidan (inte som en nedladdad bild — det fungerar
                inte för stora filer som Mora Väst). Öppna området så kartan hinner laddas, gå
                tillbaka till guiden och klicka «Försök igen» om den inte syns.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Bekräfta i Importera delkarta fastnar eller ger fel</h3>
              <p className="mt-1">
                På stora områden kan «Skapa utcheckning och checka in» ta längre tid. Vänta tills
                sidan öppnar utcheckningen. Om något går fel: försök igen från steget «Bekräfta»
                (eller kör om guiden om kartan fått en ny version under tiden).
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">En stor karta går inte att öppna</h3>
              <p className="mt-1">
                Efter uppladdning av stora .ocd-filer (t.ex. Mora Väst) kan det stå «Parsar…» en
                stund. Om kartan fortfarande saknas: ladda om sidan. Kartbilden skapas automatiskt
                — öppna området eller «Visa karta» och vänta tills den ritas. Ladda ner via «Ladda
                ner» om du vill öppna filen i OCAD.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Vad är Fältredigering?</h3>
              <p className="mt-1">
                Fältredigering låter dig redigera kartobjekt direkt i webbläsaren (utan OCAD) inom
                ett utcheckat område på max 1 km². Administratörer har alltid tillgång; övriga får
                rättigheten under Admin → Användare. Efter «Checka in» godkänner en administratör
                ändringarna i en jämförelsekarta innan en ny version skapas. Se kapitlet{" "}
                <a href="#faltredigering" className="link-primary">
                  Fältredigering
                </a>
                .
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Vad är Lägg bana?</h3>
              <p className="mt-1">
                Lägg bana är ett verktyg för att planera orienteringsbanor ovanpå kartan. Du lägger
                först ut start, kontroller (kod 31 och uppåt) och mål; de ligger kvar på kartan till
                nästa bana. Sedan ritar du banan genom att klicka på dem i den ordning de ska
                springas. Banor sparas separat och påverkar inte kartfilen. Du kan spara privata
                eller publika banor, jämföra med skuggbana och exportera som PDF.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Påverkar banor kartfilen?</h3>
              <p className="mt-1">
                Nej. Banor är overlay-lager som lagras separat. Kartversioner ändras bara via
                uppladdning eller utcheckningsintegration.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Varför ser jag bara en version i historiken?</h3>
              <p className="mt-1">
                Versionshistoriken är en tabell med alla versioner. Om listan verkar kort kan det
                bero på att färre versioner finns uppladdade — expandera eller scrolla i tabellen.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">GPS fungerar inte i kartvyn</h3>
              <p className="mt-1">
                Kartan måste vara georefererad och enheten måste tillåta platsåtkomst i
                webbläsaren. Prova utomhus med bra mottagning. Knappen Min position visas bara när
                GPS är tillgängligt.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Jag ser inte den senaste versionen</h3>
              <p className="mt-1">
                Som läsare visas bara publicerade versioner. Be en redaktör publicera versionen om
                den ska vara tillgänglig.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Uppladdningen misslyckades</h3>
              <p className="mt-1">
                Kontrollera att filen har ändelsen .ocd och att den inte är korrupt. Mycket stora
                filer kan ta längre tid — vänta och försök igen vid timeout.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Utcheckningsdiffen tar lång tid efter incheckning</h3>
              <p className="mt-1">
                Diffen jämför din incheckning med utcheckningsfilen (inte hela grundkartan), så även
                stora kartor ska normalt bli klara inom någon minut. Sidan startar beräkningen
                automatiskt. Om något går fel: använd «Försök beräkna diff igen» eller «Starta om».
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Jämförelsen tar lång tid</h3>
              <p className="mt-1">
                Det är normalt för stora kartor. En spinner visar aktuellt steg (ladda filer, parsa,
                beräkna diff) och förfluten tid. Sidan uppdateras automatiskt. Om det verkar ha
                fastnat: använd «Starta om jämförelse».
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Vad är skillnaden mellan Verifiera och Jämför?</h3>
              <p className="mt-1">
                Verifiera jämför två filer tillfälligt utan att spara. Jämför i versionshistoriken
                arbetar med sparade versioner och stödjer export.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Varför varnas jag vid uppladdning?</h3>
              <p className="mt-1">
                Om det finns aktiva utcheckningar varnar systemet innan du laddar upp en hel karta.
                Full uppladdning kan påverka parallellt arbete i utcheckade områden. Använd utcheckning
                och integration om du redigerat via utcheckningsfiler.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-slate-900">Behöver du mer hjälp?</h3>
              <p className="mt-1">
                Kontakta klubbens administratör eller kartaansvarig i IFK Mora OK.
              </p>
            </div>
          </div>
        </HelpSection>
      </div>
    </div>
  );
}
