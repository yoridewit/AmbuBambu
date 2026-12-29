"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProgress, levelInfo } from "@/lib/progress";
import { FeedbackKnop } from "./Feedback";
import { Icon } from "./Icon";

const LINKS = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/quiz", label: "Quiz", icon: "quiz" },
  { href: "/casussen", label: "Inzetten", icon: "ambu" },
  { href: "/naslag", label: "Naslag", icon: "boek" },
  { href: "/rekenen", label: "Rekenen", icon: "ampul", desktop: true },
] as const;

export function Nav() {
  const path = usePathname();
  const { progress, user, ready } = useProgress();
  const lv = levelInfo(progress.xp);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-lijn bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-2.5">
          <div className="flex items-center gap-1">
            <Link href="/" className="text-xl font-bold tracking-tight text-ambu-donker">
              ambu<span className="text-ambu-blauw">bambu</span>
            </Link>
            {/* ruime klikzone om het kleine label */}
            <Link href="/beta" title="Dit is een beta: lees wat dat betekent" className="group -my-2 px-1 py-2.5">
              <span className="block rounded-full bg-ambu-geel px-2 py-0.5 text-xs font-semibold text-ambu-donker group-hover:underline">beta</span>
            </Link>
          </div>
          <nav className="hidden gap-1 sm:flex lg:ml-4">
            {LINKS.slice(1).map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${active(l.href) ? "bg-ambu-blauw/10 text-ambu-blauw" : "text-slate-600 hover:bg-slate-100"}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <FeedbackKnop className="hidden rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 sm:block">
              <Icon naam="praat" size={16} /> Feedback
            </FeedbackKnop>
            {ready && (
              <>
                <span title="Dagen op rij" className="font-semibold whitespace-nowrap max-[359px]:hidden">
                  {progress.streak.current} {progress.streak.current === 1 ? "dag" : "dagen"}
                </span>
                <span title="Level" className="hidden rounded-full bg-ambu-geel px-2 py-0.5 font-semibold lg:inline">
                  Lvl {lv.level}
                </span>
                <span title="Punten" className="font-semibold text-ambu-blauw whitespace-nowrap">
                  {progress.xp} pt
                </span>
              </>
            )}
            <Link href="/account" className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-ambu-blauw/10 text-sm font-semibold text-ambu-blauw" title="Account">
              {user?.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.photoURL} alt="" className="h-full w-full object-cover" />
              ) : user ? (
                (user.displayName ?? user.email ?? "?")[0].toUpperCase()
              ) : (
                <Icon naam="persoon" size={18} />
              )}
            </Link>
          </div>
        </div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1 border-t border-lijn bg-white px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] sm:hidden">
        {LINKS.filter((l) => !("desktop" in l)).map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold ${active(l.href) ? "bg-ambu-blauw/10 text-ambu-blauw" : "text-slate-500"}`}
          >
            <Icon naam={l.icon} size={22} />
            {l.label}
          </Link>
        ))}
        <FeedbackKnop className="flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-semibold text-slate-500">
          <Icon naam="praat" size={22} />
          Feedback
        </FeedbackKnop>
      </nav>
    </>
  );
}
