// Extrait de l'export national des prélèvements du contrôle sanitaire (ARS, fichier DIS_PLV_<année>.txt,
// CSV) les prélèvements des UDI de Bordeaux décrites dans src/data/secteurs.json, et écrit
// src/data/prelevements-reels.json. Usage : node scripts/extraire-prelevements.mjs chemin/DIS_PLV_2026.txt
import { readFileSync, writeFileSync } from "node:fs";

const fichier = process.argv[2];
if (!fichier) {
  console.error("Usage : node scripts/extraire-prelevements.mjs chemin/DIS_PLV_2026.txt");
  process.exit(1);
}

const PARTICULES = new Set(["de", "du", "des", "la", "le", "les", "sur", "en", "et"]);
/** Noms accentués ou réordonnés (le fichier source est en majuscules sans accents). */
const NOMS_OFFICIELS = {
  "AMBARES-ET-LAGRAVE": "Ambarès-et-Lagrave",
  AMBES: "Ambès",
  BEGLES: "Bègles",
  "BOUSCAT (LE)": "Le Bouscat",
  LEOGNAN: "Léognan",
  MERIGNAC: "Mérignac",
  "SAINT-LOUBES": "Saint-Loubès",
  "SAINT-MEDARD-EN-JALLES": "Saint-Médard-en-Jalles",
};

/** « VILLENAVE-D'ORNON » → « Villenave-d’Ornon ». */
function formaterCommune(nom) {
  if (NOMS_OFFICIELS[nom]) return NOMS_OFFICIELS[nom];
  return nom
    .toLowerCase()
    .replace(/'/g, "’")
    .replace(/[\p{L}]+/gu, (mot, position) =>
      position > 0 && (PARTICULES.has(mot) || mot === "d" || mot === "l") ? mot : mot[0].toUpperCase() + mot.slice(1),
    );
}

/** Typographie française des conclusions (apostrophes, point manquant avant « Le prélèvement de confirmation »). */
function formaterConclusion(texte) {
  return texte.trim().replace(/\s+/g, " ").replace(/'/g, "’").replace(/([a-zé]) (Le prélèvement)/g, "$1. $2");
}

/** Découpe une ligne CSV dont les champs sont entre guillemets. */
function champs(ligne) {
  const valeurs = [];
  let courant = "";
  let entreGuillemets = false;
  for (let i = 0; i < ligne.length; i++) {
    const c = ligne[i];
    if (c === '"') {
      if (entreGuillemets && ligne[i + 1] === '"') {
        courant += '"';
        i++;
      } else entreGuillemets = !entreGuillemets;
    } else if (c === "," && !entreGuillemets) {
      valeurs.push(courant);
      courant = "";
    } else courant += c;
  }
  valeurs.push(courant);
  return valeurs;
}

const secteurs = JSON.parse(readFileSync(new URL("../src/data/secteurs.json", import.meta.url), "utf8"));
const codes = new Set(Object.keys(secteurs.udi).filter((code) => code.startsWith("033")));

const [entete, ...lignes] = readFileSync(fichier, "utf8").split(/\r?\n/).filter(Boolean);
const colonnes = champs(entete);
const col = (nom) => colonnes.indexOf(nom);

const udi = {};
for (const ligne of lignes) {
  const v = champs(ligne);
  const code = v[col("cdreseau")];
  if (!codes.has(code)) continue;
  (udi[code] ??= []).push({
    date: v[col("dateprel")],
    heure: v[col("heureprel")].replace("h", ":"),
    commune: formaterCommune(v[col("nomcommuneprinc")]),
    conclusion: formaterConclusion(v[col("conclusionprel")]),
    // C : conforme, N : non conforme, S : sans objet (paramètres non recherchés).
    conformite: {
      bacterio: v[col("plvconformitebacterio")],
      chimique: v[col("plvconformitechimique")],
      referenceBact: v[col("plvconformitereferencebact")],
      referenceChim: v[col("plvconformitereferencechim")],
    },
  });
}
for (const prelevements of Object.values(udi)) prelevements.sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));

const dates = Object.values(udi).flat().map((p) => p.date).sort();
const sortie = {
  _source: `Contrôle sanitaire de l'eau potable (ARS), fichier DIS_PLV_2026 : prélèvements du ${dates[0]} au ${dates[dates.length - 1]}, UDI de Bordeaux du prototype. Conclusions reprises telles quelles.`,
  udi,
};
writeFileSync(new URL("../src/data/prelevements-reels.json", import.meta.url), JSON.stringify(sortie, null, 1) + "\n");
console.log(`${Object.keys(udi).length} UDI, ${dates.length} prélèvements.`);
