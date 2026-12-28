import Link from "next/link";
import { notFound } from "next/navigation";
import { PAGES, getPage, CATEGORIES } from "@/lib/content-server";
import { Markdown } from "@/components/Markdown";
import { PageTools } from "@/components/PageTools";
import themas from "../../../../../content/themas.json";
import type { Page as P } from "@/lib/types";

export function generateStaticParams() {
  return PAGES.map((p) => ({ cat: p.cat, slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ cat: string; slug: string }> }) {
  const { cat, slug } = await params;
  const p = getPage(`${cat}/${slug}`);
  return { title: p ? `${p.title} · AmbuBambu` : "AmbuBambu" };
}

const href = (p: P) => `/naslag/${p.cat}/${p.slug}`;

function medSamenvatting(m: P) {
  // eigenschappen / contra-indicatie / bijwerkingen uit de medicatiepagina (zonder protocol-lijst)
  return m.body.split(/\*\*Protocollen\*\*/)[0].trim();
}

export default async function Page({ params }: { params: Promise<{ cat: string; slug: string }> }) {
  const { cat, slug } = await params;
  const p = getPage(`${cat}/${slug}`);
  if (!p) notFound();
  const catLabel = CATEGORIES.find((c) => c.key === p.cat)?.label ?? p.cat;
  const isProtocol = p.cat.endsWith("protocollen");
  const thema = [...themas.themas, ...themas.extra].find((t) => t.key === p.thema);
  const vlpa = p.vlpa ? getPage(p.vlpa) : null;
  const meds = p.medicatie.map(getPage).filter(Boolean) as P[];
  const verr = p.verrichtingen.map(getPage).filter(Boolean) as P[];
  const redeneer = p.redeneerhulpen.map(getPage).filter(Boolean) as P[];
  const gebruiktIn = (p.gebruiktIn ?? []).map(getPage).filter(Boolean) as P[];
  // VLPA-pagina: terug naar het protocol
  const protocolVanVlpa = p.cat === "vlpa" ? PAGES.find((x) => x.vlpa === p.id) : null;

  return (
    <article className="mx-auto max-w-3xl space-y-5">
      <div className="text-sm text-slate-500">
        <Link href="/naslag">Naslag</Link> › <Link href={`/naslag/${p.cat}`}>{catLabel}</Link>
      </div>
      <header>
        <h1 className="break-words text-2xl font-extrabold sm:text-3xl">{p.title}</h1>
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          {thema && (
            <span className="rounded-full px-2 py-0.5 font-semibold text-white" style={{ background: thema.kleur }}>
              {thema.label}
            </span>
          )}
          {p.set !== "HC" && <span className="rounded-full bg-slate-200 px-2 py-0.5">LPA-{p.set}</span>}
          {p.regionaal && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-sky-800">landelijk + regionaal (IJsselland)</span>}
          {p.revisie && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
              revisie #{p.revisie} · {p.datum}
            </span>
          )}
        </div>
      </header>

      <PageTools id={p.id} isProtocol={isProtocol} />

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <Markdown>{p.body}</Markdown>
      </section>

      {p.toelichting && (
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-2 text-lg font-bold">💡 Toelichting</h2>
          <Markdown>{p.toelichting}</Markdown>
        </section>
      )}

      {meds.length > 0 && (
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-2 text-lg font-bold">💊 Medicatie in dit protocol</h2>
          <div className="space-y-2">
            {meds.map((m) => (
              <details key={m.id} className="rounded-xl border border-slate-200 px-4 py-2">
                <summary className="cursor-pointer font-semibold">{m.title}</summary>
                <Markdown className="mt-2 text-sm">{medSamenvatting(m)}</Markdown>
                <Link href={href(m)} className="text-xs text-blue-700 underline">
                  volledige medicatiekaart
                </Link>
              </details>
            ))}
          </div>
        </section>
      )}

      {vlpa && (
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-1 text-lg font-bold">📚 Waarom? Verantwoording (VLPA)</h2>
          <p className="mb-2 text-xs text-slate-500">De onderbouwing en bronnen achter dit protocol.</p>
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-ambu-groen">Toon verantwoording</summary>
            <Markdown className="mt-3 text-sm">{vlpa.body + (vlpa.toelichting ? "\n\n" + vlpa.toelichting : "")}</Markdown>
          </details>
        </section>
      )}

      {(verr.length > 0 || redeneer.length > 0 || gebruiktIn.length > 0 || protocolVanVlpa) && (
        <section className="grid gap-4 sm:grid-cols-2">
          {verr.length > 0 && <LinkList title="🛠️ Verrichtingen" items={verr} />}
          {redeneer.length > 0 && <LinkList title="🧭 Redeneerhulpen" items={redeneer} />}
          {gebruiktIn.length > 0 && <LinkList title="📋 Gebruikt in protocollen" items={gebruiktIn} />}
          {protocolVanVlpa && <LinkList title="📋 Bijbehorend protocol" items={[protocolVanVlpa]} />}
        </section>
      )}
    </article>
  );
}

function LinkList({ title, items }: { title: string; items: P[] }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="mb-2 font-bold">{title}</h2>
      <ul className="space-y-1 text-sm">
        {items.map((i) => (
          <li key={i.id}>
            <Link href={href(i)} className="text-blue-700 hover:underline">
              {i.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
