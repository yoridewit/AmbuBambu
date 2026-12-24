"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProgress, levelInfo } from "@/lib/progress";
import { FeedbackKnop } from "./Feedback";

const LINKS = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/quiz", label: "Quiz", icon: "❓" },
  { href: "/casussen", label: "Inzetten", icon: "🚨" },
  { href: "/naslag", label: "Naslag", icon: "📖" },
  { href: "/rekenen", label: "Rekenen", icon: "🧮", desktop: true },
];

export function Nav() {
  const path = usePathname();
  const { progress, user, ready } = useProgress();
  const lv = levelInfo(progress.xp);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur">
        <div className="battenburg h-1.5 w-full" />
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight text-ambu-donker">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-ambu-geel text-lg">🚑</span>
            <span className="text-lg">
              Ambu<span className="text-ambu-blauw">Bambu</span>
            </span>
          </Link>
          <nav className="ml-4 hidden gap-1 sm:flex">
            {LINKS.slice(1).map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${active(l.href) ? "bg-ambu-groen text-white" : "text-slate-600 hover:bg-slate-100"}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <FeedbackKnop className="hidden rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 sm:block">💬 Feedback</FeedbackKnop>
            {ready && (
              <>
                <span title="Streak (dagen op rij)" className="font-semibold">
                  🔥 {progress.streak.current}
                </span>
                <span title="Level" className="hidden rounded-full bg-ambu-geel/60 px-2 py-0.5 font-semibold sm:inline">
                  Lvl {lv.level}
                </span>
                <span title="Punten" className="font-semibold text-ambu-groen">
                  ⭐ {progress.xp}
                </span>
              </>
            )}
            <Link href="/account" className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-slate-200 text-sm" title="Account">
              {user?.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.photoURL} alt="" className="h-full w-full object-cover" />
              ) : user ? (
                (user.displayName ?? user.email ?? "?")[0].toUpperCase()
              ) : (
                "👤"
              )}
            </Link>
          </div>
        </div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-black/10 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
        {LINKS.filter((l) => !("desktop" in l)).map((l) => (
          <Link key={l.href} href={l.href} className={`flex flex-col items-center py-2 text-[11px] ${active(l.href) ? "text-ambu-groen font-semibold" : "text-slate-500"}`}>
            <span className="text-lg leading-none">{l.icon}</span>
            {l.label}
          </Link>
        ))}
        <FeedbackKnop className="flex flex-col items-center py-2 text-[11px] text-slate-500">
          <span className="text-lg leading-none">💬</span>
          Feedback
        </FeedbackKnop>
      </nav>
    </>
  );
}
