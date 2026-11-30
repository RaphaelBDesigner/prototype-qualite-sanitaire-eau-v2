import { secteurParCode } from "./secteurs";
import { datesReelles, parametreHorsReference, prelevementDuJour, prelevementsReels, bilanReel } from "./prelevementsReels";

/**
 * Résultats d'analyses du prototype (données fictives).
 * Pesticides et Dureté reprennent les valeurs des maquettes ; les autres paramètres sont générés
 * de façon déterministe à partir du code de l'UDI, pour que chaque secteur ait ses propres valeurs.
 * UDI de Bordeaux : dates, conclusions et non-conformités des prélèvements réels de l'ARS (voir prelevementsReels.ts).
 */

export type Groupe = "sanitaire" | "reference" | "caracteristique" | "radioactivite" | "surveillance";

/** Filtres « Paramètres » du volet Analyses (maquette). */
export const FILTRES = ["Nitrates", "Pesticides", "PFAS", "Dureté", "Goût", "Odeur", "Couleur", "Chlore"] as const;
export type Filtre = (typeof FILTRES)[number];

export type EtatParametre = "depassement" | "surveiller" | "conforme";

export type Mesure = {
  date: string;
  valeur: number;
  /** Conclusion sanitaire de l'ARS du prélèvement (prélèvements réels uniquement). */
  conclusion?: string;
};

export type Indicateur = {
  id: string;
  nom: string;
  unite: string;
  /** Seuil (valeur maximale), absent pour les paramètres sans seuil. */
  limite?: number;
  /** Nature du seuil : limite réglementaire (défaut), référence de qualité ou valeur indicative. */
  seuil?: "limite" | "reference" | "indicative";
  description: string;
  mesures: Mesure[];
};

export type Parametre = {
  id: string;
  nom: string;
  groupe: Groupe;
  filtres?: Filtre[];
  description: string;
  /** Une famille (ex. Pesticides) regroupe plusieurs substances suivies individuellement. */
  nbSubstances?: number;
  indicateurs: Indicateur[];
  /** Bilan annuel affiché en tête du volet d'une famille. */
  bilan?: { note: Note; prelevements: number; conformite: number; substances: number; limite: string; maximum: string };
};

export type Note = "A" | "B" | "C" | "D";

export const LIBELLES_NOTES: Record<Note, string> = {
  A: "Très bonne qualité",
  B: "Bonne qualité",
  C: "Qualité moyenne",
  D: "Qualité insuffisante",
};

export const GROUPES: { id: Groupe; titre: string; aide: string }[] = [
  {
    id: "sanitaire",
    titre: "Paramètres sanitaires",
    aide: "Paramètres pouvant avoir un effet sur la santé : ils doivent respecter une limite réglementaire.",
  },
  {
    id: "reference",
    titre: "Références de qualité",
    aide: "Indicateurs du bon fonctionnement des installations, sans effet direct sur la santé.",
  },
  {
    id: "caracteristique",
    titre: "Caractéristiques de l’eau",
    aide: "Propriétés naturelles de l’eau (minéralisation, acidité, température…).",
  },
  { id: "radioactivite", titre: "Radioactivité", aide: "Indicateurs de radioactivité naturelle ou artificielle de l’eau." },
  {
    id: "surveillance",
    titre: "Paramètres sous surveillance",
    aide: "Substances émergentes suivies par précaution (liste de vigilance européenne), avec une valeur indicative et non une limite réglementaire.",
  },
];

/** Dates des prélèvements des 12 derniers mois (format ISO). */
export const DATES_PRELEVEMENTS = ["2025-11-12", "2026-01-14", "2026-03-11", "2026-05-13", "2026-06-10", "2026-07-09"];

const serie = (valeurs: number[], dates = DATES_PRELEVEMENTS): Mesure[] => valeurs.map((valeur, i) => ({ date: dates[i], valeur }));

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
function aleatoire(graine: string) {
  let a = [...graine].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761), 1779033703) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Definition = {
  nom: string;
  groupe: Groupe;
  /** Filtres « Paramètres » du volet Analyses qui retiennent ce paramètre. */
  filtres?: Filtre[];
  unite: string;
  limite?: number;
  /** Valeur typique, autour de laquelle les mesures sont générées. */
  typique: number;
  description: string;
  nbSubstances?: number;
};

// Liste et groupes repris de la maquette « Détails des analyses » (maquettes/modale-detail-analyses.pdf).
// Limites, références de qualité et valeurs indicatives : ordres de grandeur réglementaires, valeurs mesurées fictives.
const DEFINITIONS: Definition[] = [
  { nom: "Bactériologie", groupe: "sanitaire", unite: "n/100 mL", limite: 0, typique: 0, nbSubstances: 2, description: "Recherche d’Escherichia coli et d’entérocoques, bactéries indicatrices d’une contamination fécale." },
  { nom: "PFAS", groupe: "sanitaire", filtres: ["PFAS"], unite: "µg/L", limite: 0.1, typique: 0.03, nbSubstances: 20, description: "Somme de 20 substances perfluoroalkylées, très persistantes dans l’environnement." },
  { nom: "Nitrates", groupe: "sanitaire", filtres: ["Nitrates"], unite: "mg/L", limite: 50, typique: 18, description: "Issus principalement des engrais agricoles et des rejets d’eaux usées." },
  { nom: "Nitrites", groupe: "sanitaire", filtres: ["Nitrates"], unite: "mg/L", limite: 0.5, typique: 0.02, description: "Forme intermédiaire de l’azote, surveillée en sortie de traitement." },
  { nom: "Nitrates/50 + Nitrites/3", groupe: "sanitaire", filtres: ["Nitrates"], unite: "sans unité", limite: 1, typique: 0.4, nbSubstances: 2, description: "Indicateur combinant nitrates et nitrites, qui doit rester inférieur à 1." },
  { nom: "Plomb", groupe: "sanitaire", unite: "µg/L", limite: 10, typique: 1.5, description: "Provient surtout des anciennes canalisations en plomb." },
  { nom: "Fluorures", groupe: "sanitaire", unite: "mg/L", limite: 1.5, typique: 0.2, description: "Présents naturellement dans certaines eaux souterraines." },
  { nom: "Trihalométhanes (THM4)", groupe: "sanitaire", unite: "µg/L", limite: 100, typique: 15, nbSubstances: 4, description: "Sous-produits de la chloration de l’eau." },
  { nom: "1,2-dichloroéthane", groupe: "sanitaire", unite: "µg/L", limite: 3, typique: 0.1, description: "Solvant chloré d’origine industrielle." },
  { nom: "AHA (acides haloacétiques)", groupe: "sanitaire", unite: "µg/L", limite: 60, typique: 5, nbSubstances: 5, description: "Sous-produits de la désinfection de l’eau." },
  { nom: "Acrylamide", groupe: "sanitaire", unite: "µg/L", limite: 0.1, typique: 0.01, description: "Résidu possible de produits de traitement de l’eau." },
  { nom: "Antimoine", groupe: "sanitaire", unite: "µg/L", limite: 10, typique: 0.5, description: "Peut provenir de certains matériaux au contact de l’eau." },
  { nom: "Arsenic", groupe: "sanitaire", unite: "µg/L", limite: 10, typique: 2, description: "Élément naturellement présent dans certains sols." },
  { nom: "Benzo(a)pyrène", groupe: "sanitaire", unite: "µg/L", limite: 0.01, typique: 0.001, description: "Hydrocarbure issu de combustions incomplètes." },
  { nom: "Benzène", groupe: "sanitaire", unite: "µg/L", limite: 1, typique: 0.05, description: "Composé organique d’origine industrielle." },
  { nom: "Bisphénol A", groupe: "sanitaire", unite: "µg/L", limite: 2.5, typique: 0.05, description: "Perturbateur endocrinien pouvant migrer depuis certains matériaux." },
  { nom: "Bore", groupe: "sanitaire", unite: "mg/L", limite: 1.5, typique: 0.05, description: "Élément d’origine naturelle ou issu de détergents." },
  { nom: "Bromates", groupe: "sanitaire", unite: "µg/L", limite: 10, typique: 2, description: "Sous-produits de la désinfection de l’eau par l’ozone." },
  { nom: "Cadmium", groupe: "sanitaire", unite: "µg/L", limite: 5, typique: 0.2, description: "Métal pouvant provenir de rejets industriels." },
  { nom: "Chlorates", groupe: "sanitaire", filtres: ["Chlore"], unite: "µg/L", limite: 250, typique: 30, description: "Sous-produits de la désinfection au dioxyde de chlore." },
  { nom: "Chlorites", groupe: "sanitaire", filtres: ["Chlore"], unite: "µg/L", limite: 250, typique: 20, description: "Sous-produits de la désinfection au dioxyde de chlore." },
  { nom: "Chlorure de vinyle", groupe: "sanitaire", unite: "µg/L", limite: 0.5, typique: 0.05, description: "Peut migrer depuis certaines anciennes canalisations en PVC." },
  { nom: "Chrome total et hexavalent", groupe: "sanitaire", unite: "µg/L", limite: 25, typique: 1, nbSubstances: 2, description: "Métal d’origine naturelle ou industrielle." },
  { nom: "Cuivre", groupe: "sanitaire", unite: "mg/L", limite: 2, typique: 0.05, description: "Provient principalement des canalisations intérieures en cuivre." },
  { nom: "Cyanures totaux", groupe: "sanitaire", unite: "µg/L", limite: 50, typique: 2, description: "Composés pouvant provenir de rejets industriels." },
  { nom: "HAP (HPAT4)", groupe: "sanitaire", unite: "µg/L", limite: 0.1, typique: 0.005, nbSubstances: 4, description: "Hydrocarbures aromatiques polycycliques, issus de combustions incomplètes." },
  { nom: "Mercure", groupe: "sanitaire", unite: "µg/L", limite: 1, typique: 0.05, description: "Métal toxique, rarement détecté dans l’eau du robinet." },
  { nom: "Microcystines totales", groupe: "sanitaire", unite: "µg/L", limite: 1, typique: 0.05, description: "Toxines produites par certaines cyanobactéries." },
  { nom: "Nickel", groupe: "sanitaire", unite: "µg/L", limite: 20, typique: 2, description: "Peut provenir de la robinetterie." },
  { nom: "Sélénium", groupe: "sanitaire", unite: "µg/L", limite: 20, typique: 1, description: "Élément présent naturellement dans certaines nappes." },
  { nom: "Tri + tétrachloroéthylène", groupe: "sanitaire", unite: "µg/L", limite: 10, typique: 0.5, nbSubstances: 2, description: "Solvants chlorés d’origine industrielle." },
  { nom: "Uranium", groupe: "sanitaire", unite: "µg/L", limite: 30, typique: 1, description: "Élément radioactif naturel présent dans certaines roches." },
  { nom: "Épichlorhydrine", groupe: "sanitaire", unite: "µg/L", limite: 0.1, typique: 0.01, description: "Résidu possible de certains revêtements de canalisations." },

  { nom: "Chlore libre", groupe: "reference", filtres: ["Chlore"], unite: "mg/L", typique: 0.2, description: "Désinfectant résiduel garantissant la qualité de l’eau jusqu’au robinet." },
  { nom: "Saveur", groupe: "reference", filtres: ["Goût", "Odeur"], unite: "taux de dilution", limite: 3, typique: 1, description: "Goût et odeur de l’eau, évalués par un panel (taux de dilution avant disparition)." },
  { nom: "Aluminium total", groupe: "reference", unite: "µg/L", limite: 200, typique: 20, description: "Peut provenir des produits de traitement de l’eau." },
  { nom: "Ammonium", groupe: "reference", unite: "mg/L", limite: 0.1, typique: 0.02, description: "Indicateur d’une pollution organique." },
  { nom: "Aspect", groupe: "reference", filtres: ["Couleur"], unite: "classe (0 = normal)", typique: 0, description: "Examen visuel de l’eau : limpidité, présence de particules." },
  { nom: "Turbidité", groupe: "reference", unite: "NFU", limite: 2, typique: 0.2, description: "Mesure de la limpidité de l’eau au robinet." },
  { nom: "Bactéries coliformes", groupe: "reference", unite: "n/100 mL", limite: 0, typique: 0, description: "Indicateur de l’efficacité du traitement." },
  { nom: "Bactéries et spores sulfito-réductrices", groupe: "reference", unite: "n/100 mL", limite: 0, typique: 0, description: "Indicateur de l’efficacité de la filtration." },
  { nom: "Baryum", groupe: "reference", unite: "mg/L", limite: 0.7, typique: 0.05, description: "Élément d’origine naturelle." },
  { nom: "Carbone organique total", groupe: "reference", unite: "mg/L", limite: 2, typique: 1, description: "Quantité de matière organique dans l’eau." },
  { nom: "Chlore total", groupe: "reference", filtres: ["Chlore"], unite: "mg/L", typique: 0.3, description: "Chlore libre et chlore combiné." },
  { nom: "Chlorures", groupe: "reference", unite: "mg/L", limite: 250, typique: 40, description: "Sels minéraux donnant un goût salé au-delà d’un certain seuil." },
  { nom: "Couleur", groupe: "reference", filtres: ["Couleur"], unite: "mg/L Pt", limite: 15, typique: 2, description: "Coloration de l’eau, souvent liée à la matière organique." },
  { nom: "Fer total", groupe: "reference", unite: "µg/L", limite: 200, typique: 15, description: "Peut colorer l’eau et provenir des canalisations." },
  { nom: "Germes revivifiables à 22 °C", groupe: "reference", unite: "n/mL", typique: 3, description: "Flore bactérienne générale de l’eau." },
  { nom: "Germes revivifiables à 36 °C", groupe: "reference", unite: "n/mL", typique: 1, description: "Flore bactérienne générale de l’eau." },
  { nom: "Manganèse total", groupe: "reference", unite: "µg/L", limite: 50, typique: 3, description: "Élément naturel pouvant colorer l’eau." },

  { nom: "Calcium", groupe: "caracteristique", filtres: ["Dureté"], unite: "mg/L", typique: 105, description: "Principal responsable du calcaire." },
  { nom: "Conductivité à 25 °C", groupe: "caracteristique", unite: "µS/cm", limite: 1100, typique: 620, description: "Mesure de la minéralisation de l’eau." },
  { nom: "Magnésium", groupe: "caracteristique", filtres: ["Dureté"], unite: "mg/L", typique: 9, description: "Minéral contribuant à la dureté de l’eau." },
  { nom: "Sodium", groupe: "caracteristique", unite: "mg/L", limite: 200, typique: 22, description: "Sel minéral naturellement présent dans l’eau." },
  { nom: "Température de l’eau", groupe: "caracteristique", unite: "°C", limite: 25, typique: 14, description: "Température mesurée au moment du prélèvement." },
  { nom: "Titre alcalimétrique complet (TAC)", groupe: "caracteristique", filtres: ["Dureté"], unite: "°f", typique: 24, description: "Teneur en bicarbonates, liée au pouvoir tampon de l’eau." },
  { nom: "pH", groupe: "caracteristique", unite: "unité pH", typique: 7.4, description: "Mesure de l’acidité de l’eau (entre 6,5 et 9 pour une eau de bonne qualité)." },
  { nom: "Équilibre calcocarbonique", groupe: "caracteristique", filtres: ["Dureté"], unite: "indice de saturation", typique: 0.1, description: "Indique si l’eau est entartrante ou agressive pour les canalisations." },

  { nom: "Tritium", groupe: "radioactivite", unite: "Bq/L", limite: 100, typique: 5, description: "Isotope radioactif de l’hydrogène." },
  { nom: "Activité alpha globale", groupe: "radioactivite", unite: "Bq/L", limite: 0.1, typique: 0.03, description: "Indicateur de radioactivité naturelle." },
  { nom: "Activité bêta globale", groupe: "radioactivite", unite: "Bq/L", limite: 1, typique: 0.1, description: "Indicateur de radioactivité." },
  { nom: "Dose indicative", groupe: "radioactivite", unite: "mSv/an", limite: 0.1, typique: 0.01, description: "Exposition annuelle estimée liée à la consommation de l’eau." },
  { nom: "Radionucléides", groupe: "radioactivite", unite: "Bq/L", typique: 0.05, description: "Recherche de radionucléides spécifiques lorsque les indicateurs globaux sont élevés." },
  { nom: "Radon", groupe: "radioactivite", unite: "Bq/L", limite: 100, typique: 15, description: "Gaz radioactif naturel, présent dans certaines eaux souterraines (valeur de référence : 100 Bq/L)." },

  { nom: "Perchlorates", groupe: "surveillance", unite: "µg/L", limite: 15, typique: 2, description: "Ions d’origine industrielle ou militaire, suivis par précaution." },
  { nom: "17-bêta-estradiol", groupe: "surveillance", unite: "ng/L", limite: 1, typique: 0.1, description: "Hormone, perturbateur endocrinien inscrit sur la liste de vigilance européenne (valeur indicative : 1 ng/L)." },
  { nom: "Nonylphénol", groupe: "surveillance", unite: "ng/L", limite: 300, typique: 20, description: "Perturbateur endocrinien inscrit sur la liste de vigilance européenne (valeur indicative : 300 ng/L)." },
];

const identifiant = (nom: string) =>
  nom
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** Pesticides : valeurs des maquettes (dépassement le 09/07/2026). */
const PESTICIDES: Parametre = {
  id: "pesticides",
  nom: "Pesticides",
  groupe: "sanitaire",
  filtres: ["Pesticides"],
  nbSubstances: 256,
  description:
    "Résidus de produits phytosanitaires (herbicides, fongicides) et de leurs dérivés de dégradation.",
  bilan: { note: "A", prelevements: 5, conformite: 100, substances: 256, limite: "0,1 µg/L", maximum: "0 µg/L" },
  indicateurs: [
    {
      id: "chlorothalonil-r417888",
      nom: "Chlorothalonil R417888",
      unite: "µg/L",
      limite: 0.1,
      description: "Résidu de dégradation d’un fongicide agricole, recherché car jugé préoccupant pour la santé.",
      mesures: serie([0.037, 0.022, 0.037, 0.037, 0.06, 0.147]),
    },
    {
      id: "chlorothalonil-4-hydroxy",
      nom: "Chlorothalonil-4-hydroxy",
      unite: "µg/L",
      limite: 0.1,
      description: "Résidu de dégradation d’un fongicide agricole, recherché car jugé préoccupant pour la santé.",
      mesures: serie([0.041, 0.035, 0.048, 0.052, 0.071, 0.147]),
    },
  ],
};

/** Dureté : valeurs proches de la maquette (22,4 °f). */
const DURETE: Parametre = {
  id: "durete",
  nom: "Dureté",
  groupe: "caracteristique",
  filtres: ["Dureté"],
  description: "Quantité de calcium et de magnésium dans l’eau. Une eau dure n’est pas dangereuse pour la santé.",
  indicateurs: [
    {
      id: "durete",
      nom: "Dureté",
      unite: "°f",
      description: "Quantité de calcium et de magnésium dans l’eau. Une eau dure n’est pas dangereuse pour la santé.",
      mesures: serie([23.1, 22.8, 21.9, 22.6, 23.4, 22.4]),
    },
  ],
};

/** Échelle de dureté (°f), utilisée par le volet Dureté. */
export const ECHELLE_DURETE = [
  { libelle: "Très douce", plage: "moins de 7 °f", max: 7 },
  { libelle: "Douce", plage: "7 à 15 °f", max: 15 },
  { libelle: "Moyennement dure", plage: "15 à 25 °f", max: 25 },
  { libelle: "Dure", plage: "25 à 42 °f", max: 42 },
  { libelle: "Très dure", plage: "plus de 42 °f", max: Infinity },
];

function generer(definition: Definition, codeUdi: string, dates = DATES_PRELEVEMENTS): Parametre {
  const id = identifiant(definition.nom);
  const hasard = aleatoire(`${codeUdi}-${id}`);
  const { typique, limite } = definition;
  const valeurs = dates.map(() => {
    if (typique === 0) return 0;
    const v = typique * (0.6 + hasard() * 0.8);
    // Les valeurs générées restent sous le seuil (les dépassements sont placés explicitement).
    return limite !== undefined && v > limite * 0.95 ? limite * 0.9 : v;
  });
  const precision = typique >= 10 ? 1 : typique >= 1 ? 2 : 3;
  return {
    id,
    nom: definition.nom,
    groupe: definition.groupe,
    filtres: definition.filtres,
    nbSubstances: definition.nbSubstances,
    description: definition.description,
    indicateurs: [
      {
        id,
        nom: definition.nom,
        unite: definition.unite,
        limite,
        seuil: definition.groupe === "sanitaire" ? "limite" : definition.groupe === "surveillance" ? "indicative" : "reference",
        description: definition.description,
        mesures: serie(valeurs.map((v) => Number(v.toFixed(precision))), dates),
      },
    ],
  };
}

const cache = new Map<string, Parametre[]>();

/** Ordre de la maquette : Pesticides en tête des paramètres sanitaires, Dureté en tête des caractéristiques (avant Calcium). */
const indexCalcium = (parametres: Parametre[]) => parametres.findIndex((p) => p.id === "calcium");

/** Pesticides d'un secteur sans restriction : mêmes substances, valeurs restées sous la limite de 0,1 µg/L. */
const PESTICIDES_CONFORMES: Parametre = {
  ...PESTICIDES,
  indicateurs: PESTICIDES.indicateurs.map((indicateur, i) => ({
    ...indicateur,
    mesures: serie(i === 0 ? [0.037, 0.022, 0.037, 0.037, 0.048, 0.052] : [0.041, 0.035, 0.048, 0.052, 0.058, 0.061]),
  })),
};

/** Pesticides de Lille Centre : dépassements les 10/06 et 09/07/2026, d'où « Dépassement de limite ». */
const UDI_LILLE_CENTRE = "059000545";
const PESTICIDES_DEPASSEMENT: Parametre = {
  ...PESTICIDES,
  indicateurs: PESTICIDES.indicateurs.map((indicateur, i) => ({
    ...indicateur,
    mesures: serie(i === 0 ? [0.037, 0.022, 0.037, 0.037, 0.112, 0.147] : [0.041, 0.035, 0.048, 0.052, 0.071, 0.147]),
  })),
};

/** Valeurs fictives d'un indicateur autour d'une valeur typique, une par date. */
function valeursAutour(graine: string, dates: string[], typique: number, ecart: number, decimales: number) {
  const hasard = aleatoire(graine);
  return dates.map(() => Number((typique + (hasard() * 2 - 1) * ecart).toFixed(decimales)));
}

/** Valeur placée un jour de non-conformité à une référence de qualité (au-dessus de la référence). */
const VALEURS_HORS_REFERENCE: Record<string, number> = { turbidite: 2.4, "bacteries-et-spores-sulfito-reductrices": 3 };

/**
 * UDI dont les prélèvements réels sont connus (Bordeaux) : mesures aux dates réelles, conclusion de l'ARS sur
 * chaque prélèvement réel, et dépassement du paramètre cité par l'ARS les jours de non-conformité.
 */
function parametresReels(codeUdi: string): Parametre[] | undefined {
  const dates = datesReelles(codeUdi);
  const prelevements = prelevementsReels(codeUdi);
  if (!dates || !prelevements) return undefined;
  const generes = DEFINITIONS.map((definition) => generer(definition, codeUdi, dates));
  const pesticides: Parametre = {
    ...PESTICIDES,
    indicateurs: PESTICIDES.indicateurs.map((indicateur) => ({
      ...indicateur,
      mesures: serie(valeursAutour(`${codeUdi}-${indicateur.id}`, dates, 0.04, 0.02, 3), dates),
    })),
  };
  const durete: Parametre = {
    ...DURETE,
    indicateurs: DURETE.indicateurs.map((indicateur) => ({
      ...indicateur,
      mesures: serie(valeursAutour(`${codeUdi}-durete`, dates, 22.8, 1.2, 1), dates),
    })),
  };
  const parametres = [pesticides, ...generes.slice(0, indexCalcium(generes)), durete, ...generes.slice(indexCalcium(generes))];
  const datesDesPrelevements = new Set(prelevements.map((p) => p.date));
  for (const parametre of parametres) {
    for (const indicateur of parametre.indicateurs) {
      indicateur.mesures = indicateur.mesures.map((mesure) => {
        if (!datesDesPrelevements.has(mesure.date)) return mesure;
        const prelevement = prelevementDuJour(prelevements, mesure.date);
        const horsReference = parametreHorsReference(prelevement) === indicateur.id;
        return {
          ...mesure,
          valeur: horsReference ? VALEURS_HORS_REFERENCE[indicateur.id] : mesure.valeur,
          conclusion: prelevement.conclusion,
        };
      });
    }
  }
  return parametres;
}

/** Tous les paramètres analysés pour une UDI. */
export function parametresDeLUdi(codeUdi: string): Parametre[] {
  const enCache = cache.get(codeUdi);
  if (enCache) return enCache;
  const reels = parametresReels(codeUdi);
  if (reels) {
    cache.set(codeUdi, reels);
    return reels;
  }
  const generes = DEFINITIONS.map((definition) => generer(definition, codeUdi));
  const sansRestriction = secteurParCode(codeUdi)?.secteur.properties.statut === "aucune";
  // Cohérence avec la situation du secteur : sans restriction connue, aucun paramètre ne dépasse son seuil
  // (les valeurs générées restent sous le seuil, et les pesticides restent sous 0,1 µg/L).
  if (sansRestriction) {
    const parametres = [PESTICIDES_CONFORMES, ...generes.slice(0, indexCalcium(generes)), DURETE, ...generes.slice(indexCalcium(generes))];
    cache.set(codeUdi, parametres);
    return parametres;
  }
  // Lille Centre (secteur des maquettes) : Pesticides seul en « Dépassement de limite » (2 dépassements),
  // Nitrates « À surveiller » (1 dépassement, le 11/03/2026).
  if (codeUdi === UDI_LILLE_CENTRE) {
    const nitrates = generes.find((p) => p.id === "nitrates")!.indicateurs[0];
    const nitrites = generes.find((p) => p.id === "nitrites")!.indicateurs[0];
    const combine = generes.find((p) => p.id === "nitrates-50-nitrites-3")!.indicateurs[0];
    nitrates.mesures = nitrates.mesures.map((m, i) => (i === 2 ? { ...m, valeur: 53.6 } : m));
    // L'indicateur combiné suit les nitrates et dépasse donc lui aussi 1 ce jour-là.
    combine.mesures = combine.mesures.map((m, i) =>
      i === 2 ? { ...m, valeur: Number((53.6 / 50 + nitrites.mesures[2].valeur / 3).toFixed(2)) } : m,
    );
    const parametres = [PESTICIDES_DEPASSEMENT, ...generes.slice(0, indexCalcium(generes)), DURETE, ...generes.slice(indexCalcium(generes))];
    cache.set(codeUdi, parametres);
    return parametres;
  }
  // Autres secteurs avec restriction ou interdiction : Pesticides (1 dépassement, « À surveiller ») et une référence
  // de qualité choisie de façon déterministe (2 dépassements, « Dépassement de limite »).
  // (La turbidité, ajoutée aux références pour les prélèvements réels de Bordeaux, n'est pas candidate.)
  const candidats = generes.filter((p) => p.groupe === "reference" && p.id !== "turbidite" && (p.indicateurs[0].limite ?? 0) > 0);
  const choisi = candidats[Math.floor(aleatoire(codeUdi)() * candidats.length)].indicateurs[0];
  const valeurDepassement = Number(((choisi.limite ?? 0) * 1.2).toPrecision(2));
  choisi.mesures = choisi.mesures.map((m, i) => (i >= choisi.mesures.length - 2 ? { ...m, valeur: valeurDepassement } : m));
  const parametres = [PESTICIDES, ...generes.slice(0, indexCalcium(generes)), DURETE, ...generes.slice(indexCalcium(generes))];
  cache.set(codeUdi, parametres);
  return parametres;
}

export function parametre(codeUdi: string, idParametre: string) {
  return parametresDeLUdi(codeUdi).find((p) => p.id === idParametre);
}

export function depasse(indicateur: Indicateur, mesure: Mesure) {
  return indicateur.limite !== undefined && mesure.valeur > indicateur.limite;
}

/** Statut selon le nombre de dépassements sur la période affichée : 0 conforme, 1 à surveiller, 2 ou plus dépassement. */
function etatSelonDepassements(nombre: number): EtatParametre {
  return nombre === 0 ? "conforme" : nombre === 1 ? "surveiller" : "depassement";
}

/** Nombre de prélèvements de la période où au moins un indicateur du paramètre dépasse son seuil. */
export function nbDepassements(parametre: Parametre) {
  const dates = new Set(parametre.indicateurs.flatMap((indicateur) => indicateur.mesures.map((m) => m.date)));
  return [...dates].filter((date) =>
    parametre.indicateurs.some((indicateur) => indicateur.mesures.some((m) => m.date === date && depasse(indicateur, m))),
  ).length;
}

export function etatParametre(parametre: Parametre): EtatParametre {
  return etatSelonDepassements(nbDepassements(parametre));
}

export function etatIndicateur(indicateur: Indicateur): EtatParametre {
  return etatSelonDepassements(indicateur.mesures.filter((m) => depasse(indicateur, m)).length);
}

/** Bilan des prélèvements de la période : un prélèvement est en dépassement si au moins un paramètre y dépasse son seuil. */
export function bilanPrelevements(codeUdi: string) {
  const reel = bilanReel(codeUdi);
  if (reel) return reel;
  const parametres = parametresDeLUdi(codeUdi);
  const depassements = DATES_PRELEVEMENTS.filter((date) =>
    parametres.some((p) => p.indicateurs.some((indicateur) => indicateur.mesures.some((m) => m.date === date && depasse(indicateur, m)))),
  ).length;
  return { conformes: DATES_PRELEVEMENTS.length - depassements, depassements, depassementsReference: 0 };
}

/** Format français : virgule décimale. */
export function formaterValeur(valeur: number) {
  return valeur.toLocaleString("fr-FR", { maximumFractionDigits: 3 });
}

export function formaterDate(dateIso: string, format: "court" | "long" = "court") {
  const date = new Date(`${dateIso}T12:00:00`);
  return format === "long"
    ? date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
    : date.toLocaleDateString("fr-FR");
}
