# 🚑 AmbuBambu: LPA leren

Een leerwebsite voor het **Landelijk Protocol Ambulancezorg (LPA)**, gemaakt voor de opleiding ambulanceverpleegkundige.

- 🚨 **Inzetten (hoofdmoot)**: casussen van melding tot overdracht met PAT/PAP, primary survey, gericht onderzoek, besluiten en nabespreking. De homepagina stuurt je steeds naar de volgende inzet op basis van je zwakste protocollen.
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
| Thema's en welke protocollen erbij horen | `content/themas.json` |

Kaarten hebben een vaste ID op basis van hun inhoud. Pas je een protocol aan, dan begint die kaart opnieuw; de rest van je voortgang blijft staan.

## Techniek

Next.js 16 (App Router, statisch gegenereerd), Tailwind CSS 4, Firebase Auth + Firestore, react-markdown. Slimme herhaling: een vereenvoudigde SM-2 (`src/lib/srs.ts`).
