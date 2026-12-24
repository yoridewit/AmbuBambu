"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { PAGE, PROTOCOLS, THEMAS, pageHref } from "@/lib/data";
import { nieuweVraag, type QuizSoort } from "@/lib/quiz";
import { useProgress, XP } from "@/lib/progress";
import { useFeedbackPlek } from "@/lib/feedback";
import type { QuizVraag } from "@/lib/types";
import { Select } from "./Flashcards";

const RONDE = 10;
const SNEL_SEC = 60;

export function Quiz() {
  const sp = useSearchParams();
  const { recordQuiz } = useProgress();
  const [soort, setSoort] = useState<QuizSoort>("mix");
  const [pageId, setPageId] = useState(sp.get("p") ?? "");
  const [thema, setThema] = useState("");
  const [snel, setSnel] = useState(sp.get("snel") === "1");
  const [running, setRunning] = useState(false);
  const [vraag, setVraag] = useState<QuizVraag | null>(null);
  const [gekozen, setGekozen] = useState<number | null>(null);
  const [nr, setNr] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [tijd, setTijd] = useState(SNEL_SEC);
  const [klaar, setKlaar] = useState(false);
  const [record, setRecord] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useFeedbackPlek(running && vraag ? `Quizvraag: ${vraag.vraag}` : "Quiz");

  useEffect(() => {
    setRecord(Number(localStorage.getItem("ambubambu:snelrecord") ?? 0));
  }, []);

  const filter = useCallback(
    (id: string) => (!pageId || id === pageId) && (!thema || PAGE[id]?.thema === thema),
    [pageId, thema],
  );
  const volgende = useCallback(() => {
    const v = nieuweVraag(snel ? "dosering" : soort, pageId || thema ? filter : undefined);
    setVraag(v);
    setGekozen(null);
  }, [snel, soort, pageId, thema, filter]);

  function start() {
    setRunning(true);
    setKlaar(false);
    setNr(1);
    setScore(0);
    setCombo(0);
    setTijd(SNEL_SEC);
    volgende();
    if (snel) {
      if (timer.current) clearInterval(timer.current);
      timer.current = setInterval(() => setTijd((t) => t - 1), 1000);
    }
  }

  useEffect(() => {
    if (snel && running && tijd <= 0) {
      if (timer.current) clearInterval(timer.current);
      setKlaar(true);
      setRunning(false);
      if (score > record) {
        setRecord(score);
        localStorage.setItem("ambubambu:snelrecord", String(score));
      }
    }
  }, [tijd, snel, running, score, record]);
  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);

  function kies(i: number) {
    if (gekozen !== null || !vraag) return;
    setGekozen(i);
    const ok = i === vraag.juist;
    const pagina = vraag.pagina && PAGE[vraag.pagina] ? vraag.pagina : undefined;
    if (snel) {
      const bonus = ok ? Math.min(3, 1 + Math.floor(combo / 3)) : 0;
      recordQuiz(pagina, ok, XP.quizGoed * bonus || 1);
      setScore((s) => s + (ok ? bonus : 0));
      setCombo((c) => (ok ? c + 1 : 0));
      setTimeout(() => {
        setNr((n) => n + 1);
        volgende();
      }, ok ? 450 : 1400);
    } else {
      recordQuiz(pagina, ok);
      if (ok) setScore((s) => s + 1);
    }
  }

  function verder() {
    if (nr >= RONDE) {
      setKlaar(true);
      setRunning(false);
      return;
    }
    setNr((n) => n + 1);
    volgende();
  }

  // ---------- start ----------
  if (!running && !klaar) {
    return (
      <div className="space-y-5">
        <div className="flex items-center">
          <h1 className="text-2xl font-extrabold">❓ Quiz</h1>
          <Link href="/rekenen" className="ml-auto rounded-xl bg-white px-3 py-1.5 text-sm font-semibold shadow-sm">
            🧮 Rekentrainer
          </Link>
        </div>
        <div className="flex gap-2">
          <Tab on={!snel} onClick={() => setSnel(false)}>
            🎯 Normale ronde
          </Tab>
          <Tab on={snel} onClick={() => setSnel(true)}>
            ⚡ Snelronde doseringen
          </Tab>
        </div>
        <p className="text-sm text-slate-600">
          {snel
            ? `Zoveel mogelijk doseringen goed in ${SNEL_SEC} seconden. Drie goed op rij geeft een combo-bonus. Je record: ${record}.`
            : `${RONDE} vragen met uitleg. Vragen worden automatisch gemaakt uit de LPA, plus eigen vragen over klinisch redeneren.`}
        </p>
        <div className="grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-3">
          {!snel && (
            <Select
              label="Soort vragen"
              value={soort}
              onChange={(v) => setSoort(v as QuizSoort)}
              options={[
                ["mix", "Alles door elkaar"],
                ["dosering", "Doseringen"],
                ["medicijn", "Medicatie"],
                ["ziektescript", "Ziektebeelden herkennen"],
                ["eigen", "Klinisch redeneren / waarom"],
              ]}
            />
          )}
          <Select label="Thema" value={thema} onChange={setThema} options={[["", "Alle thema's"], ...THEMAS.slice(0, 12).map((t) => [t.key, t.label] as [string, string])]} />
          <Select label="Protocol" value={pageId} onChange={setPageId} options={[["", "Alle protocollen"], ...PROTOCOLS.map((p) => [p.id, p.title] as [string, string])]} />
        </div>
        <button onClick={start} className="rounded-xl bg-ambu-groen px-6 py-3 text-lg font-bold text-white shadow hover:brightness-110">
          Start {snel ? "snelronde" : "quiz"}
        </button>
      </div>
    );
  }

  // ---------- klaar ----------
  if (klaar) {
    return (
      <div className="pop mx-auto max-w-md space-y-4 rounded-2xl bg-white p-8 text-center shadow">
        <div className="text-5xl">{snel ? "⚡" : score >= RONDE * 0.8 ? "🏆" : score >= RONDE * 0.5 ? "👍" : "📚"}</div>
        <h2 className="text-xl font-extrabold">{snel ? `${score} punten!` : `${score} van de ${RONDE} goed`}</h2>
        {snel && <p className="text-sm text-slate-500">{score >= record && score > 0 ? "Nieuw record! 🎉" : `Record: ${record}`}</p>}
        <div className="flex justify-center gap-3">
          <button onClick={start} className="rounded-xl bg-ambu-groen px-4 py-2 font-semibold text-white">
            Nog een ronde
          </button>
          <button onClick={() => setKlaar(false)} className="rounded-xl bg-slate-100 px-4 py-2 font-semibold">
            Instellingen
          </button>
        </div>
      </div>
    );
  }

  if (!vraag) {
    return (
      <div className="space-y-3">
        <p>Er konden geen vragen gemaakt worden voor deze selectie.</p>
        <button onClick={() => setRunning(false)} className="rounded-xl bg-slate-100 px-4 py-2">
          Terug
        </button>
      </div>
    );
  }

  // ---------- vraag ----------
  const ok = gekozen !== null && gekozen === vraag.juist;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <button
          onClick={() => {
            setRunning(false);
            if (timer.current) clearInterval(timer.current);
          }}
        >
          ✕ Stop
        </button>
        {snel ? (
          <>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div className={`h-full transition-all ${tijd < 10 ? "bg-red-500" : "bg-ambu-geel"}`} style={{ width: `${(tijd / SNEL_SEC) * 100}%` }} />
            </div>
            <span className="tabular-nums font-bold">{tijd}s</span>
            <span className="font-bold text-ambu-groen">⭐ {score}</span>
            {combo >= 3 && <span className="pop rounded-full bg-orange-500 px-2 text-xs font-bold text-white">combo x{Math.min(3, 1 + Math.floor(combo / 3))}</span>}
          </>
        ) : (
          <>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full bg-ambu-groen transition-all" style={{ width: `${((nr - 1) / RONDE) * 100}%` }} />
            </div>
            <span className="tabular-nums">
              {nr}/{RONDE}
            </span>
          </>
        )}
      </div>

      <div key={vraag.id + nr} className="pop rounded-2xl bg-white p-5 shadow-md">
        <div className="md text-[17px]">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{vraag.vraag}</ReactMarkdown>
        </div>
        <div className="mt-4 grid gap-2">
          {vraag.opties.map((o, i) => {
            const isJuist = i === vraag.juist;
            const style =
              gekozen === null
                ? "bg-slate-50 hover:bg-ambu-geel/40 border-slate-200"
                : isJuist
                  ? "bg-green-100 border-green-500"
                  : i === gekozen
                    ? "bg-red-100 border-red-400 shake"
                    : "bg-slate-50 border-slate-200 opacity-60";
            return (
              <button key={i} onClick={() => kies(i)} className={`rounded-xl border-2 px-4 py-3 text-left transition ${style}`}>
                <span className="mr-2 font-bold text-slate-400">{"ABCD"[i]}</span>
                {o}
              </button>
            );
          })}
        </div>
        {gekozen !== null && !snel && (
          <div className={`mt-4 rounded-xl p-4 text-sm ${ok ? "bg-green-50" : "bg-red-50"}`}>
            <p className="mb-1 font-bold">{ok ? "✅ Goed!" : "❌ Helaas"}</p>
            <div className="md">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{vraag.uitleg}</ReactMarkdown>
            </div>
            {vraag.pagina && PAGE[vraag.pagina] && (
              <Link href={pageHref(vraag.pagina)} target="_blank" className="mt-2 inline-block text-xs text-blue-700 underline">
                📖 {PAGE[vraag.pagina].title}
              </Link>
            )}
          </div>
        )}
      </div>
      {gekozen !== null && !snel && (
        <button onClick={verder} className="w-full rounded-xl bg-ambu-donker py-3 font-bold text-white">
          {nr >= RONDE ? "Bekijk resultaat" : "Volgende vraag →"}
        </button>
      )}
    </div>
  );
}

function Tab({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`rounded-xl px-4 py-2 text-sm font-semibold ${on ? "bg-ambu-donker text-white" : "bg-white shadow-sm"}`}>
      {children}
    </button>
  );
}
