import { BRONNEN, REDACTIE, type Controlepunt } from "@/lib/bronnen";

/** "Nog te controleren": punten met letterlijke citaten, en onderaan de bronnen in APA-stijl */
export default function Controlepunten({ punten }: { punten: Controlepunt[] }) {
  const citaten = punten.flatMap((p) => (typeof p === "string" ? [] : p.citaten));
  const bronnen = [...new Set(citaten.map((c) => c.bron))].map((id) => BRONNEN[id]).sort((a, b) => a.auteurs.localeCompare(b.auteurs, "nl"));
  const uitLeerboek = bronnen.some((b) => b.leerboek);

  return (
    <div className="rounded-xl bg-ambu-geel/25 p-3 text-xs text-ambu-donker">
      <b>Nog te controleren</b>
      {uitLeerboek && " (bij verschillen tussen boek en LPA is het LPA leidend voor handelen en doseringen)"}:
      <ul className="ml-4 mt-1 list-disc space-y-2">
        {punten.map((p, i) =>
          typeof p === "string" ? (
            <li key={i}>{p}</li>
          ) : (
            <li key={i}>
              {p.tekst}
              {p.citaten.map((c, j) => {
                const b = BRONNEN[c.bron];
                return (
                  <p key={j} className="mt-1 border-l-2 border-ambu-donker/30 pl-2">
                    {c.citaat ? <>“{c.citaat.replace(/\.$/, "")}”</> : c.parafrase} ({b.kort}, {b.jaar}, {c.plek}).
                  </p>
                );
              })}
            </li>
          ),
        )}
      </ul>
      {bronnen.length > 0 && (
        <div className="mt-3 border-t border-ambu-donker/20 pt-2">
          <b>Literatuur</b>
          {bronnen.map((b) => (
            <p key={b.auteurs + b.werk} className="mt-1 break-words pl-4 -indent-4">
              {b.auteurs} ({b.jaar}). {b.deel && `${b.deel}. `}
              {b.leerboek && REDACTIE}
              <i>{b.werk}</i>
              {b.rest}{" "}
              <a href={b.url} target="_blank" rel="noreferrer" className="break-words underline">
                {b.url}
              </a>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
