"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useProgress } from "@/lib/progress";
import { groepen, status, volgende, type LeerStatus } from "@/lib/leerpad";
import { CARDS } from "@/lib/data";
import { isDue } from "@/lib/srs";

const ICON: Record<LeerStatus, string> = { nieuw: "○", gelezen: "◔", bezig: "◐", klaar: "●" };

export function LeerpadOverzicht() {
  const { progress, ready } = useProgress();
  const gs = useMemo(() => groepen(), []);
  const next = ready ? volgende(progress) : null;
  const due = CARDS.filter((c) => isDue(progress.cards[c.id])).length;
  if (!ready) return null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Leerpad</h1>
        <p className="mt-1 text-sm text-slate-600">
          Per onderwerp: eerst <b>lezen</b>, dan <b>meerkeuze</b> oefenen in stapels van max. 10 kaarten. Ken je een kaart 2 keer goed, dan gaat hij naar{" "}
          <b>Herhalen</b>, waar je hem later uit je hoofd ophaalt.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {next && (
          <Link href={`/leerpad/${next.cat}/${next.slug}`} className="rounded-2xl bg-ambu-blauw p-4 text-white kaart transition hover:-translate-y-0.5">
            <div className="text-xs font-semibold uppercase text-white/70">Volgende stap</div>
            <div className="text-lg font-extrabold">{next.title}</div>
          </Link>
        )}
        <Link href="/leren" className={`rounded-2xl p-4 kaart transition hover:-translate-y-0.5 ${due ? "bg-ambu-blauw/10 text-ambu-blauw" : "bg-white"}`}>
          <div className="text-xs font-semibold uppercase opacity-70">Herhalen</div>
          <div className="text-lg font-extrabold">{due ? `${due} kaarten klaar` : "Niets te herhalen"}</div>
        </Link>
      </div>
      {gs.map((g) => {
        const st = g.paginas.map((p) => ({ p, s: status(p.id, progress) }));
        const klaar = st.filter((x) => x.s.status === "klaar").length;
        return (
          <section key={g.key} className="rounded-2xl bg-white p-4 kaart">
            <div className="mb-2 flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ background: g.kleur }} />
              <h2 className="font-bold">{g.label}</h2>
              <span className="ml-auto text-xs text-slate-400">
                {klaar}/{g.paginas.length} klaar
              </span>
            </div>
            <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
              {st.map(({ p, s }) => (
                <li key={p.id}>
                  <Link href={`/leerpad/${p.cat}/${p.slug}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
                    <span className="w-5 text-center">{ICON[s.status]}</span>
                    <span className="flex-1 truncate">{p.title}</span>
                    <span className="text-xs tabular-nums text-slate-400">
                      {s.geleerd}/{s.totaal}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
