import { Icon } from "./Icon";

/** Meerkeuze-antwoord met aankruisvakje en schaduwrand. */
export function Keuze({
  beantwoord,
  juist,
  gekozen,
  onClick,
  children,
  className = "",
}: {
  beantwoord: boolean;
  juist: boolean;
  gekozen: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const staat = !beantwoord ? "" : juist ? "keuze-goed" : gekozen ? "keuze-fout" : "keuze-dof";
  return (
    <button onClick={onClick} className={`keuze ${staat} ${className}`}>
      <span className="keuze-vak">
        {beantwoord && juist && <Icon naam="check" size={16} dik={3.5} />}
        {beantwoord && !juist && gekozen && <Icon naam="kruis" size={14} dik={3.5} className="text-ambu-rood" />}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
      {beantwoord && (juist || gekozen) && <span className="sr-only">{juist ? "(goed antwoord)" : "(jouw antwoord, niet juist)"}</span>}
    </button>
  );
}
