import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, pagesIn } from "@/lib/content-server";
import { MasteryDot } from "@/components/PageTools";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ cat: c.key }));
}

export default async function Page({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  const c = CATEGORIES.find((x) => x.key === cat);
  if (!c) notFound();
  const pages = pagesIn(cat);
  return (
    <div className="space-y-4">
      <Link href="/naslag" className="text-sm text-slate-500">
        ← Naslag
      </Link>
      <h1 className="text-2xl font-extrabold">{c.label}</h1>
      <ul className="divide-y divide-slate-100 rounded-2xl bg-white kaart">
        {pages.map((p) => (
          <li key={p.id}>
            <Link href={`/naslag/${p.cat}/${p.slug}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
              <MasteryDot id={p.id} />
              <span className="flex-1">{p.title}</span>
              {p.regionaal && <span className="rounded bg-ambu-blauw/10 px-1.5 text-[10px] text-ambu-blauw">regionaal</span>}
              {p.datum && <span className="hidden text-xs text-slate-400 sm:inline">{p.datum}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
