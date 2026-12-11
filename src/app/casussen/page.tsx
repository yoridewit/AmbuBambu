import { CASUSSEN } from "@/lib/casussen";
import { CasusLijst } from "@/components/Casus";

export const metadata = { title: "Casussen · AmbuBambu" };

export default function Page() {
  return <CasusLijst casussen={CASUSSEN.map(({ id, titel, thema, niveau, melding, stappen }) => ({ id, titel, thema, niveau, melding, stappen: stappen.length }))} />;
}
