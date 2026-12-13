import { CASUSSEN } from "@/lib/casussen";
import { INZETTEN } from "@/lib/inzet";
import { CasusLijst } from "@/components/Casus";
import { InzetLijst } from "@/components/Inzet";

export const metadata = { title: "Casussen · AmbuBambu" };

export default function Page() {
  return (
    <div className="space-y-10">
      <InzetLijst inzetten={INZETTEN} />
      <CasusLijst casussen={CASUSSEN.map(({ id, titel, thema, niveau, melding, stappen }) => ({ id, titel, thema, niveau, melding, stappen: stappen.length }))} />
    </div>
  );
}
