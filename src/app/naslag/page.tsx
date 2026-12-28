import Link from "next/link";
import { CATEGORIES } from "@/lib/content-server";
import { NaslagZoek } from "@/components/NaslagZoek";
import { Icon, type IconNaam } from "@/components/Icon";

export const metadata = { title: "Naslag · AmbuBambu" };

const ICONS: Record<string, IconNaam> = {
  protocollen: "lijst",
  medicatie: "pil",
  redeneerhulpen: "kompas",
  verrichtingen: "schaar",
  ziektescripts: "puls",
  ingangsklachten: "deur",
  vlpa: "boek",
  begrippen: "letters",
  c2000: "radio",
  overig: "map",
};

export default function Page() {
  const hc = CATEGORIES.filter((c) => c.set === "HC");
  const mclc = CATEGORIES.filter((c) => c.set !== "HC");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Naslag</h1>
      <NaslagZoek />
      <section>
        <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">LPA (hoogcomplex)</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {hc.map((c) => (
            <Link key={c.key} href={`/naslag/${c.key}`} className="rounded-2xl bg-white p-4 kaart transition hover:-translate-y-0.5 hover:border-ambu-blauw">
              <div className="mb-1 grid h-11 w-11 place-items-center rounded-2xl bg-ambu-blauw/10 text-ambu-blauw">
                <Icon naam={ICONS[c.key] ?? "blad"} size={24} />
              </div>
              <div className="mt-1 font-bold">{c.label}</div>
              <div className="text-xs text-slate-500">{c.count} pagina&apos;s</div>
            </Link>
          ))}
        </div>
      </section>
      {mclc.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">Midden- en laagcomplex (LPLMA)</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {mclc.map((c) => (
              <Link key={c.key} href={`/naslag/${c.key}`} className="rounded-2xl bg-white p-4 kaart hover:border-ambu-blauw">
                <div className="font-bold">{c.label}</div>
                <div className="text-xs text-slate-500">{c.count} pagina&apos;s</div>
              </Link>
            ))}
          </div>
        </section>
      )}
      <p className="text-xs text-slate-400">Bron: export van de Ambulancezorg-app (regio IJsselland). Raadpleeg in de praktijk altijd de officiële app.</p>
    </div>
  );
}
