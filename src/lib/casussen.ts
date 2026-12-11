import data from "../../content/casussen.json";
import type { Casus } from "./types";

export const CASUSSEN = (data as unknown as { casussen: Casus[] }).casussen;
