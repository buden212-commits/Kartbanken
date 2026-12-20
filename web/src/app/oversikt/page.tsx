import type { Metadata } from "next";
import { OverviewMapClient } from "@/components/overview-map-client";

export const metadata: Metadata = {
  title: "Kartöversikt",
};

export default function OversiktPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="page-eyebrow">IFK Mora · Orientering</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
        Kartöversikt
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        Klubbens orienteringskartor på sin geografiska plats. Klicka på en karta för att öppna
        området. Sprint, MTBO och SkidO ingår inte.
      </p>
      <OverviewMapClient />
    </div>
  );
}
