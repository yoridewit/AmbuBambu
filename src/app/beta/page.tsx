import Link from "next/link";

export const metadata = { title: "Beta · AmbuBambu" };

export default function Page() {
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-extrabold">Dit is een beta</h1>
      <p>AmbuBambu is nog in ontwikkeling. Je kunt alles al gebruiken, maar er kunnen nog fouten in zitten.</p>

      <section className="space-y-2 rounded-2xl bg-white p-5 kaart">
        <h2 className="font-bold">Controleer wat je leert</h2>
        <p className="text-sm">
          De inzetten, casussen en quizvragen zijn zelf samengesteld op basis van het Landelijk Protocol Ambulancezorg. Een vraag, antwoord of dosering kan dus onjuist of onvolledig zijn.
        </p>
        <p className="text-sm">
          Gebruik AmbuBambu alleen om te leren. Raadpleeg in de praktijk altijd de officiële Ambulancezorg-app.
        </p>
      </section>

      <section className="space-y-3 rounded-2xl bg-white p-5 kaart">
        <h2 className="font-bold">Je feedback is welkom</h2>
        <p className="text-sm">
          Klopt er iets niet, is iets onduidelijk of heb je een idee? Laat het weten. Gaat het over een bepaalde inzet of vraag, gebruik dan de knop <b>Feedback</b> in het menu op dat scherm. Dan zien we meteen waar het over gaat.
        </p>
        <p className="text-sm text-slate-600">Om feedback te versturen moet je ingelogd zijn.</p>
        <Link href="/feedback" className="block w-full knop bg-ambu-blauw py-3 text-center font-bold text-white">
          Geef feedback
        </Link>
      </section>
    </div>
  );
}
