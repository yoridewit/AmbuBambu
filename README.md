# 🚑 Ambuddy: LPA leren

Een leerwebsite voor het **Landelijk Protocol Ambulancezorg (LPA)**, gemaakt voor de opleiding ambulanceverpleegkundige.

- 🚨 **Inzetten (hoofdmoot)**: casussen van melding tot overdracht met PAT/PAP, primary survey, gericht onderzoek, besluiten en nabespreking. De homepagina stuurt je steeds naar de volgende inzet op basis van je zwakste protocollen. Met **Stap terug** ga je tijdens een inzet terug: PAP, PAT en onderzoek kun je aanpassen, beantwoorde vragen kun je alleen teruglezen.
- ❓ **Quiz** met uitleg, en een ⚡ **snelronde doseringen** van 60 seconden met combo's.
- 🚑 **Korte casussen** klinisch redeneren: stap voor stap van melding tot overdracht.
- 🧮 **Rekentrainer**: mg/kg-doseringen bij kinderen, inclusief maximale doses.
- 📖 **Naslag**: alle protocollen met toelichting, VLPA-verantwoording, medicatie, verrichtingen en redeneerhulpen aan elkaar gekoppeld.
- 📊 **Dashboard**: punten, levels, dagstreak, dagdoel en een beheersingspercentage per protocol en thema (op basis van je antwoorden in inzetten en quiz).
- 👤 **Inloggen met Firebase** (Google of e-mail): je voortgang staat in Firestore en is op al je apparaten hetzelfde. Zonder inloggen wordt alles in de browser bewaard.

> ⚠️ Dit is een leerhulpmiddel. Raadpleeg in de praktijk altijd de officiële Ambulancezorg-app. Casussen, quizvragen en waarom-kaarten zijn zelf samengesteld op basis van de export: controleer ze.

## Lokaal draaien

Nodig: [Node.js](https://nodejs.org) 20 of nieuwer.

```bash
git clone https://github.com/yoridewit/AmbuBambu.git
cd AmbuBambu
npm install
npm run dev
```

Open daarna http://localhost:3000.

`npm run dev` zet eerst de LPA-export (`content/lpa/export`) om naar kaarten en pagina's (`scripts/build-content.mjs`), en start dan de site.

## Firebase (inloggen en voortgang)

1. Ga naar https://console.firebase.google.com en maak een project aan (Analytics is niet nodig).
2. **Build > Authentication > Get started**: zet de providers **Google** en **Email/Password** aan.
3. **Build > Firestore Database > Create database** (productiemodus, regio bijv. `eur3`). Plak daarna bij **Rules** de inhoud van [`firestore.rules`](firestore.rules) en klik op Publish.
4. **Project settings > General > Your apps > Web (`</>`)**: registreer een web-app en kopieer de config-waarden.
5. Kopieer `.env.example` naar `.env.local` en vul de waarden in. Herstart `npm run dev`.
6. Zet je je site op Vercel, voeg dan het Vercel-domein toe bij **Authentication > Settings > Authorized domains**.

Deze `NEXT_PUBLIC_…`-waarden mogen openbaar zijn: de beveiliging zit in de Firestore-regels (iedereen kan alleen zijn eigen voortgang lezen en schrijven).

### Feedback en rollen

Op elk scherm staat een knop **💬 Feedback** (ook tijdens een inzet, met de inzet en stap erbij); algemene feedback kan op `/feedback`.

| Rol | Kan |
| --- | --- |
| Niet ingelogd | Oefenen, maar geen feedback insturen |
| Gebruiker (ingelogd) | Feedback insturen, niets van anderen lezen |
| Admin | Alle feedback lezen, afhandelen en verwijderen op `/admin/feedback` |

Zo zet je dit aan:

1. Publiceer de nieuwe [`firestore.rules`](firestore.rules) (Firestore Database > Rules). Zonder deze stap komt er geen feedback binnen.
2. Log één keer in op de site met het account dat admin moet worden.
3. Kopieer in de Firebase-console bij **Authentication > Users** de **User UID** van dat account.
4. Maak bij **Firestore Database > Data** een collectie `admins` met een document dat die UID als document-ID heeft. De velden maken niet uit, bijvoorbeeld `rol: "admin"`.

Admins kun je alleen in de console toevoegen of weghalen; vanuit de site kan dat niet. Zet geen e-mailadressen van admins in de code, want deze repo is openbaar.

## Op Vercel zetten

1. Ga naar https://vercel.com/new en importeer de repo `AmbuBambu`.
2. Vul bij **Environment Variables** dezelfde zes `NEXT_PUBLIC_FIREBASE_…`-waarden in als in `.env.local`.
3. Klik op Deploy. Elke push naar `main` wordt daarna automatisch gepubliceerd.

Lokaal met de Vercel CLI kan ook: `npm i -g vercel`, dan `vercel dev`.

## Inhoud aanpassen

| Wat | Waar |
| --- | --- |
| De LPA-export (protocollen, medicatie, VLPA, …) | `content/lpa/export/` (vervang de map door een nieuwe export, dan worden alle kaarten opnieuw gemaakt) |
| Eigen flashcards / waarom-vragen | `content/eigen-kaarten.json` |
| Eigen quizvragen | `content/quiz.json` |
| Casussen | `content/casussen.json` |
| Inzetten | `content/inzetten/*.json` |
| Materiaal bij "Wat neem je mee?" (functies) | `src/lib/materiaal.ts` |
| Optionele RAV-profielen (eigen tassen per RAV) | `content/rav-profielen.json` |
| Thema's en welke protocollen erbij horen | `content/themas.json` |

Kaarten hebben een vaste ID op basis van hun inhoud. Pas je een protocol aan, dan begint die kaart opnieuw; de rest van je voortgang blijft staan.

### Tussenstap: werkdiagnose of protocol

Na het onderzoek kiest de leerling eerst een werkdiagnose (of protocol). Zet die vraag vooraan in `vragen` met `"soort": "diagnose"` (of `"protocol"`) en `"tussenstap": true`. Pas bij de vragen daarna verschijnt de hintknop die het protocol opent. Laat de tussenstap weg als de melding het protocol al noemt (zoals bij een reanimatie of partus); de hintknop staat dan bij elke vraag.

### Wanneer A0 en een tweede ambulance

Wijst de melding op een (mogelijke) reanimatie, dan is de urgentie altijd `"A0"` en staat `"tweede"` in `pat.extra.kern`. Dat geldt ook als bij de melding onduidelijk is of de patiënt ademt. Een insult is niet standaard `"A0"`: zet dan in de melding dat de patiënt ademt. Verstikking en verbloeding zijn ook `"A0"`; daar staat `"tweede"` minstens in `pat.extra.nuttig`. Kun je de tweede ambulance ter plaatse cancelen (bijvoorbeeld bij een niet-reanimeerverklaring), zet dat dan in `pat.extra.redenen`.

### Anamnese als de patiënt niet kan antwoorden

Kan de patiënt in een inzet zelf niet (betrouwbaar) antwoorden, zet dan `"hetero": true` bij `onderzoek.sample`. De keuze heet dan heteroanamnese. Noem in de uitkomst van wie of waaruit de informatie komt, en geef `"belang": "kern"` alleen als die informatie je werkdiagnose of beleid verandert.

### Uitkomsten van aanvullend onderzoek

Kiest iemand een onderzoek dat niet in `onderzoek` staat, dan verschijnt "Geen nieuwe bevindingen naast je primary survey." Klopt dat niet met de rest van de casus (de patiënt heeft wel pijn, of is niet te testen), geef het onderzoek dan een eigen uitkomst. Voegt het voor het beleid weinig toe, gebruik dan `"belang": "weinig"`: de uitkomst verschijnt, de score blijft gelijk aan een onderzoek dat niet in de casus staat.

`buik` is het gerichte buikonderzoek bij buikklachten, zwangerschap en kraambed; `vierb` is het snelle onderzoek bij trauma. Staat `vierb` in een casus, zet `buik` er dan ook in als `"nuttig"`, zodat beide kiezen geen punten kost.

## Techniek

Next.js 16 (App Router, statisch gegenereerd), Tailwind CSS 4, Firebase Auth + Firestore, react-markdown. Slimme herhaling: een vereenvoudigde SM-2 (`src/lib/srs.ts`).

### "Wat neem je mee?" en RAV-profielen

Elke RAV deelt zijn koffers anders in. Daarom kies je in een inzet welk **materiaal** (welke functie) je nodig hebt, niet welke tas. In een inzet staat dat in `pat.materiaal`:

```json
"materiaal": { "kern": ["basis", "monitor", "o2"], "nuttig": ["brancard"], "afgeraden": { "cpap": "reden" } }
```

Gebruik alleen functie-id's uit `src/lib/materiaal.ts`: `basis`, `monitor`, `o2`, `afzuig`, `vernevel`, `cpap`, `perfusor`, `poct`, `kind`, `bevalling`, `wond`, `bekken`, `spalk`, `schep`, `wervelkolom`, `brancard`, `warmte`. Noem in een casus geen tas of koffer. `npm run check:materiaal` (ook bij `npm run build`) controleert dit.

Een RAV kan optioneel een profiel aanleveren in `content/rav-profielen.json`: per tas een naam en de functies die erin zitten. De leerling kiest dan bij stap 3 zijn RAV en ziet de eigen tassen; functies die in geen tas zitten blijven als losse keuze staan. De score blijft per functie, dus casussen hoeven niet per RAV te worden aangepast. Het profiel `voorbeeld` is fictief.
