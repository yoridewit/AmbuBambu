import "server-only";
import pagesJson from "@/generated/pages.json";
import categoriesJson from "@/generated/categories.json";
import type { Page } from "./types";

export const PAGES = pagesJson as unknown as Page[];
export const CATEGORIES = categoriesJson as { key: string; label: string; set: string; count: number }[];
const byId = new Map(PAGES.map((p) => [p.id, p]));

export function getPage(id: string) {
  return byId.get(id) ?? null;
}
export function pagesIn(cat: string) {
  return PAGES.filter((p) => p.cat === cat).sort((a, b) => a.nr - b.nr);
}
