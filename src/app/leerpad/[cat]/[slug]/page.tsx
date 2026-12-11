import { notFound } from "next/navigation";
import { PAGES, getPage } from "@/lib/content-server";
import { CARDS } from "@/lib/data";
import { Markdown } from "@/components/Markdown";
import { LeerSessie } from "@/components/LeerSessie";

const metKaarten = new Set(CARDS.map((c) => c.pageId));

export function generateStaticParams() {
  return PAGES.filter((p) => metKaarten.has(p.id)).map((p) => ({ cat: p.cat, slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ cat: string; slug: string }> }) {
  const { cat, slug } = await params;
  const p = getPage(`${cat}/${slug}`);
  return { title: p ? `Leren: ${p.title} · AmbuBambu` : "AmbuBambu" };
}

export default async function Page({ params }: { params: Promise<{ cat: string; slug: string }> }) {
  const { cat, slug } = await params;
  const p = getPage(`${cat}/${slug}`);
  if (!p) notFound();
  const meds = p.medicatie.map(getPage).filter(Boolean);
  const intro = (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-1 text-lg font-bold">📋 Wat doe je?</h2>
        <p className="mb-2 text-xs text-slate-500">Lees het protocol rustig door. Let vooral op de beslistakken (de groene koppen) en de doseringen.</p>
        <Markdown>{p.body.replace(/\]\(\/naslag\//g, "](/naslag/")}</Markdown>
      </section>
      {p.toelichting && (
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-1 text-lg font-bold">💡 Waarom?</h2>
          <Markdown>{p.toelichting}</Markdown>
        </section>
      )}
      {meds.length > 0 && (
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-2 text-lg font-bold">💊 De medicijnen in het kort</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {meds.map((m) => (
              <div key={m!.id} className="rounded-xl bg-slate-50 p-3 text-sm">
                <div className="mb-1 font-bold">{m!.title}</div>
                <Markdown className="text-[13px]">{m!.body.split(/\*\*Protocollen\*\*/)[0].replace(/voor verdere informatie:.*$/m, "").trim()}</Markdown>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
  return <LeerSessie pageId={p.id} title={p.title} intro={intro} />;
}
