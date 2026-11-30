import donnees from "../data/prelevements-reels.json";

/**
 * Prélèvements réels du contrôle sanitaire (ARS Nouvelle-Aquitaine, export DIS_PLV_2026) des UDI de Bordeaux :
 * dates, communes, conclusions sanitaires et conformités. Les valeurs des paramètres restent fictives
 * (fichier des résultats non utilisé), mais sont calées sur ces dates et ces conformités.
 * Généré par `npm run extraire:prelevements`.
 */

/** C : conforme, N : non conforme, S : sans objet (paramètres non recherchés). */
type Conformite = "C" | "N" | "S";

export type PrelevementReel = {
  date: string;
  heure: string;
  /** Commune principale du réseau indiquée par l'ARS (pas forcément le lieu du prélèvement). */
  commune: string;
  conclusion: string;
  conformite: { bacterio: Conformite; chimique: Conformite; referenceBact: Conformite; referenceChim: Conformite };
};

const PRELEVEMENTS = donnees.udi as Record<string, PrelevementReel[]>;

/** Historique fictif des 12 derniers mois, avant les prélèvements réels de novembre 2026. */
const HISTORIQUE_FICTIF = ["2025-12-10", "2026-02-11", "2026-04-15", "2026-06-17", "2026-08-19", "2026-10-14"];

export function prelevementsReels(codeUdi: string): PrelevementReel[] | undefined {
  return PRELEVEMENTS[codeUdi];
}

const horsReference = (p: PrelevementReel) => p.conformite.referenceBact === "N" || p.conformite.referenceChim === "N";
const horsLimite = (p: PrelevementReel) => p.conformite.bacterio === "N" || p.conformite.chimique === "N";

/** Prélèvement retenu pour une journée : le moins favorable, sinon le dernier de la journée. */
export function prelevementDuJour(prelevements: PrelevementReel[], date: string): PrelevementReel {
  const duJour = prelevements.filter((p) => p.date === date);
  return duJour.find(horsLimite) ?? duJour.find(horsReference) ?? duJour[duJour.length - 1];
}

/** Dates des mesures affichées (graphiques, tableaux) : historique fictif puis jours de prélèvement réels. */
export function datesReelles(codeUdi: string): string[] | undefined {
  const prelevements = PRELEVEMENTS[codeUdi];
  if (!prelevements) return undefined;
  return [...HISTORIQUE_FICTIF, ...new Set(prelevements.map((p) => p.date))];
}

/** Paramètre en cause dans une conclusion « ne satisfaisant pas aux références de qualité ». */
export function parametreHorsReference(p: PrelevementReel): "turbidite" | "bacteries-et-spores-sulfito-reductrices" | undefined {
  if (p.conformite.referenceChim === "N" && /turbidit/i.test(p.conclusion)) return "turbidite";
  if (p.conformite.referenceBact === "N" && /sulfito/i.test(p.conclusion)) return "bacteries-et-spores-sulfito-reductrices";
  return undefined;
}

/** Bilan 2026 : historique fictif de l'année (conforme) et prélèvements réels, un par un. */
export function bilanReel(codeUdi: string) {
  const prelevements = PRELEVEMENTS[codeUdi];
  if (!prelevements) return undefined;
  const historique2026 = HISTORIQUE_FICTIF.filter((date) => date.startsWith("2026")).length;
  const depassements = prelevements.filter(horsLimite).length;
  const depassementsReference = prelevements.filter((p) => !horsLimite(p) && horsReference(p)).length;
  return {
    conformes: historique2026 + prelevements.length - depassements - depassementsReference,
    depassements,
    depassementsReference,
  };
}

/** Dernier prélèvement réel (conclusion affichée en tête de fiche). */
export function dernierPrelevement(codeUdi: string): PrelevementReel | undefined {
  const prelevements = PRELEVEMENTS[codeUdi];
  return prelevements?.[prelevements.length - 1];
}
