// Gegevens die ook in de browser nodig zijn (kaarten, index). De lange teksten (pages.json) blijven op de server.
import cardsJson from "@/generated/cards.json";
import indexJson from "@/generated/index.json";
import dosesJson from "@/generated/doses.json";
import ziekteJson from "@/generated/ziektescripts.json";
import themasJson from "../../content/themas.json";
import type { Card, DoseLine, PageIndex } from "./types";

export const CARDS = cardsJson as unknown as Card[];
export const INDEX = indexJson as unknown as PageIndex[];
export const DOSES = dosesJson as unknown as DoseLine[];
export const ZIEKTESCRIPTS = ziekteJson as unknown as { id: string; title: string; secties: Record<string, string> }[];

export type Thema = { key: string; label: string; kleur: string };
export const THEMAS: Thema[] = [...themasJson.themas, ...themasJson.extra].map(({ key, label, kleur }) => ({ key, label, kleur }));
export const THEMA = Object.fromEntries(THEMAS.map((t) => [t.key, t])) as Record<string, Thema>;

export const PAGE = Object.fromEntries(INDEX.map((p) => [p.id, p])) as Record<string, PageIndex>;
export const PROTOCOLS = INDEX.filter((p) => p.cat === "protocollen" && p.nr !== 1);

export const CARD_TYPES: Record<string, string> = {
  dosering: "Doseringen",
  takken: "Beslistakken",
  start: "Start protocol",
  medicijn: "Medicatiekennis",
  ziektescript: "Ziektescripts",
  redeneerhulp: "Redeneerhulpen",
  verrichting: "Verrichtingen",
  eigen: "Verdieping",
};

export function pageHref(id: string) {
  const p = PAGE[id];
  return p ? `/naslag/${p.cat}/${p.slug}` : "/naslag";
}
