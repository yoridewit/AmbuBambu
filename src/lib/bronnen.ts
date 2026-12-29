/** Bronnen voor de citaten onder "Nog te controleren", in APA-stijl (7e editie). */

export type Citaat = {
  /** letterlijk overgenomen tekst; weglatingen als " … " */
  citaat?: string;
  /** weergave in eigen woorden (geen aanhalingstekens) */
  parafrase?: string;
  /** sleutel uit BRONNEN */
  bron: string;
  /** vindplaats in de bron, bijvoorbeeld "par. 35.2.1" */
  plek: string;
};

/** een punt is gewone tekst, of tekst met citaten eronder */
export type Controlepunt = string | { tekst: string; citaten: Citaat[] };

type Bron = {
  /** auteurs zoals in de verwijzing in de tekst */
  kort: string;
  jaar: number;
  auteurs: string;
  /** titel van het hoofdstuk of artikel (niet cursief) */
  deel?: string;
  /** cursief: boek, rapport, of tijdschrift met jaargang */
  werk: string;
  /** na het cursieve deel */
  rest: string;
  url: string;
  leerboek?: boolean;
};

/**
 * De gebruikte versie van het leerboek heeft geen paginanummers. Een citaat verwijst daarom naar de paragraaf,
 * en in de literatuurlijst staat geen paginabereik.
 */
function hoofdstuk(kort: string, auteurs: string, deel: string): Bron {
  return {
    kort,
    auteurs,
    deel,
    jaar: 2023,
    werk: "Leerboek ambulancezorg",
    rest: ". Bohn Stafleu van Loghum.",
    url: "https://doi.org/10.1007/978-90-368-2789-8",
    leerboek: true,
  };
}

export const REDACTIE = "In R. A. Lichtveld, A. Bruintjes, A. van Eldik, Y. te Braake, & M. E. Sleeswijk (Red.), ";

export const BRONNEN: Record<string, Bron> = {
  h30: hoofdstuk("Van der Putten & Van Dillen", "Van der Putten, L., & van Dillen, J.", "De zwangere patiënt"),
  h31: hoofdstuk("Ten Bos & Van Dillen", "Ten Bos, L., & van Dillen, J.", "De patiënt in partu"),
  h32: hoofdstuk("Rademaker", "Rademaker, K.", "De natte pasgeborene"),
  h33: hoofdstuk("Moors", "Moors, X.", "De jonge patiënt"),
  h35: hoofdstuk("Ayub & Kaasjager", "Ayub, N., & Kaasjager, K.", "De patiënt met diabetes"),
  h36: hoofdstuk("Everlo & Kaasjager", "Everlo, L., & Kaasjager, K.", "De patiënt met sepsis"),
  h39: hoofdstuk("Tan", "Tan, E.", "De patiënt met een trauma"),
  h40: hoofdstuk("Sleeswijk", "Sleeswijk, M.", "De bovensteluchtwegobstructie"),
  h42: hoofdstuk("Tolsma & Vennik", "Tolsma, R., & Vennik, P.", "Thoracale pijnklachten"),
  h44: hoofdstuk("Hoeijmakers & Van Dillen", "Hoeijmakers, Y., & van Dillen, J.", "De patiënte met vaginaal bloedverlies"),
  h45: hoofdstuk("Verlangen & Van Schuppen", "Verlangen, R., & van Schuppen, H.", "Patiënten met circulatiestilstand"),
  h46: hoofdstuk("Van der Veen et al.", "Van der Veen, W., van Nesselrooij, T., & Kromkamp, M.", "De patiënt met psychische klachten"),
  h49: hoofdstuk("Dippel", "Dippel, D.", "De patiënt met acute uitvalsverschijnselen"),
  h51: hoofdstuk("Innemee", "Innemee, G.", "De patiënt met afwijkende temperatuur"),
  n3svt: {
    kort: "Werkgroep N3-aanbevelingen",
    jaar: 2019,
    auteurs: "Werkgroep N3-aanbevelingen.",
    werk: "Landelijke aanbeveling acute behandeling supraventriculaire tachycardie bij neonaten",
    rest: ". Nederlandse Vereniging voor Kindergeneeskunde.",
    url: "https://assets.nvk.nl/p/491522/Documents/n3_aanbeveling%202%20svt_2019-2606c8db-b0c4-4737-81aa-4e9c05bb3c59.pdf",
  },
  ercpls: {
    kort: "Djakow et al.",
    jaar: 2025,
    auteurs:
      "Djakow, J., Turner, N. M., Skellett, S., Buysse, C. M. P., Cardona, F., de Lucas, N., del Castillo, J., Kiviranta, P., Lauridsen, K. G., Markel, F., Martinez-Mejias, A., Roggen, I., & Biarent, D.",
    deel: "European Resuscitation Council guidelines 2025: Paediatric life support",
    werk: "Resuscitation, 215",
    rest: ", Article 110767.",
    url: "https://doi.org/10.1016/j.resuscitation.2025.110767",
  },
};
