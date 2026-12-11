"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { INDEX, pageHref } from "@/lib/data";

const LABEL: Record<string, string> = {
  protocollen: "Protocol",
  medicatie: "Medicatie",
  redeneerhulpen: "Redeneerhulp",
  verrichtingen: "Verrichting",
  ziektescripts: "Ziektescript",
  vlpa: "VLPA",
  ingangsklachten: "Ingangsklacht",
};

export function NaslagZoek() {
  const [q, setQ] = useState("");
  const res = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (t.length < 2) return [];
    return INDEX.filter((p) => p.title.toLowerCase().includes(t))
      .sort((a, b) => Number(b.cat === "protocollen") - Number(a.cat === "protocollen"))
      .slice(0, 25);
  }, [q]);
  return (
    <div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="🔎 Zoek protocol, medicijn, verrichting…"
        className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 outline-none focus:border-ambu-groen"
      />
      {res.length > 0 && (
        <ul className="mt-2 divide-y divide-slate-100 rounded-xl bg-white shadow-sm">
          {res.map((p) => (
            <li key={p.id}>
              <Link href={pageHref(p.id)} className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50">
                <span className="w-24 shrink-0 text-xs text-slate-400">
                  {LABEL[p.cat] ?? p.cat} {p.set !== "HC" ? `(${p.set})` : ""}
                </span>
                <span>{p.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
