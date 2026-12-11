import Link from "next/link";
import { CATEGORIES } from "@/lib/content-server";
import { NaslagZoek } from "@/components/NaslagZoek";

export const metadata = { title: "Naslag · AmbuBambu" };

const ICONS: Record<string, string> = {
  protocollen: "📋",
  medicatie: "💊",
  redeneerhulpen: "🧭",
  verrichtingen: "🛠️",
  ziektescripts: "🧠",
  ingangsklachten: "🚪",
  vlpa: "📚",
  begrippen: "🔤",
  c2000: "📻",
  overig: "🗂️",
};

export default function Page() {
  const hc = CATEGORIES.filter((c) => c.set === "HC");
  const mclc = CATEGORIES.filter((c) => c.set !== "HC");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">📖 Naslag</h1>
      <NaslagZoek />
      <section>
        <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">LPA (hoogcomplex)</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {hc.map((c) => (
            <Link key={c.key} href={`/naslag/${c.key}`} className="rounded-2xl bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="text-2xl">{ICONS[c.key] ?? "📄"}</div>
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
              <Link key={c.key} href={`/naslag/${c.key}`} className="rounded-2xl bg-white p-4 shadow-sm hover:shadow-md">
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
