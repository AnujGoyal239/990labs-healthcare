import type { CategoryId, TubeId } from "./types.ts";

/**
 * The 20 demo tests. Prices live in each brand file.
 * Descriptions, preparation and tube types need review by the client's
 * qualified lab professional before launch.
 */
export interface CatalogueTest {
  name: string;
  /** Short label used on tubes and in tight lists. */
  short: string;
  aliases: string[];
  category: CategoryId;
  tube: TubeId;
  sample: string;
  preparation: string;
  reportTime: string;
  homeAllowed: boolean;
  about: string;
  includes: string[];
}

export const categories: Record<CategoryId, string> = {
  blood: "Blood",
  diabetes: "Diabetes",
  thyroid: "Thyroid",
  liver: "Liver",
  kidney: "Kidney",
  vitamins: "Vitamins",
  urine: "Urine",
};

export const tubes: Record<TubeId, { name: string; cap: string; use: string }> = {
  lavender: { name: "Lavender cap", cap: "#a98fd0", use: "Blood counts" },
  grey: { name: "Grey cap", cap: "#7f8a91", use: "Sugar" },
  gold: { name: "Gold cap", cap: "#dba520", use: "Organ health" },
  blue: { name: "Blue cap", cap: "#6db3dc", use: "Clotting" },
  cup: { name: "Urine cup", cap: "#e07b39", use: "Urine" },
};

const NONE = "No special preparation. Eat and drink as usual.";
const FAST = "Do not eat for 8 to 10 hours before the test. Plain water is fine.";
const BLOOD = "Blood from a vein in the arm";

const define = <T extends Record<string, CatalogueTest>>(t: T) => t;

export const catalogue = define({
  cbc: {
    name: "Complete blood count (CBC)", short: "CBC", aliases: ["cbc", "hemogram", "haemoglobin", "hemoglobin", "hb", "platelets", "full blood count"],
    category: "blood", tube: "lavender", sample: BLOOD, preparation: NONE, reportTime: "Same day", homeAllowed: true,
    about: "Counts the different cells in your blood.", includes: ["Haemoglobin", "Red cell count", "White cell count", "Differential count", "Platelet count", "Haematocrit"],
  },
  esr: {
    name: "ESR", short: "ESR", aliases: ["erythrocyte sedimentation rate", "sed rate"],
    category: "blood", tube: "lavender", sample: BLOOD, preparation: NONE, reportTime: "Same day", homeAllowed: true,
    about: "Measures how quickly red blood cells settle in a tube.", includes: ["Erythrocyte sedimentation rate"],
  },
  bloodgroup: {
    name: "Blood group and Rh type", short: "Blood group", aliases: ["blood type", "abo", "rh factor"],
    category: "blood", tube: "lavender", sample: BLOOD, preparation: NONE, reportTime: "Same day", homeAllowed: true,
    about: "Finds your ABO blood group and Rh type.", includes: ["ABO group", "Rh type"],
  },
  ptinr: {
    name: "Clotting time (PT/INR)", short: "PT/INR", aliases: ["prothrombin time", "inr", "clotting", "coagulation"],
    category: "blood", tube: "blue", sample: BLOOD, preparation: "Tell the lab about any blood-thinning medicine you take. Do not stop it unless your doctor asks.", reportTime: "Same day", homeAllowed: true,
    about: "Measures how long your blood takes to clot.", includes: ["Prothrombin time", "INR"],
  },
  fbs: {
    name: "Fasting blood sugar", short: "Fasting sugar", aliases: ["sugar", "glucose", "blood glucose", "fbs", "sugar fasting"],
    category: "diabetes", tube: "grey", sample: BLOOD, preparation: FAST, reportTime: "Same day", homeAllowed: true,
    about: "Measures the sugar in your blood after fasting.", includes: ["Fasting plasma glucose"],
  },
  rbs: {
    name: "Random blood sugar", short: "Random sugar", aliases: ["sugar", "glucose", "blood glucose", "rbs"],
    category: "diabetes", tube: "grey", sample: BLOOD, preparation: NONE, reportTime: "Same day", homeAllowed: true,
    about: "Measures the sugar in your blood at any time of day.", includes: ["Random plasma glucose"],
  },
  hba1c: {
    name: "HbA1c", short: "HbA1c", aliases: ["sugar", "3 month sugar", "average sugar", "glycated haemoglobin", "a1c", "diabetes"],
    category: "diabetes", tube: "lavender", sample: BLOOD, preparation: NONE, reportTime: "Next day", homeAllowed: true,
    about: "Shows your average blood sugar over about three months.", includes: ["HbA1c", "Estimated average glucose"],
  },
  gtt: {
    name: "Glucose tolerance test (GTT)", short: "GTT", aliases: ["sugar", "glucose", "ogtt", "pregnancy sugar"],
    category: "diabetes", tube: "grey", sample: "Blood, taken more than once over about 2 hours", preparation: FAST + " Plan to stay at the lab for about 2 hours.", reportTime: "Same day", homeAllowed: false,
    about: "Checks how your body handles a measured sugar drink.", includes: ["Fasting glucose", "1-hour glucose", "2-hour glucose"],
  },
  tsh: {
    name: "TSH", short: "TSH", aliases: ["thyroid", "thyroid stimulating hormone"],
    category: "thyroid", tube: "gold", sample: BLOOD, preparation: NONE, reportTime: "Next day", homeAllowed: true,
    about: "Measures the hormone that controls your thyroid.", includes: ["Thyroid stimulating hormone"],
  },
  thyroid: {
    name: "Thyroid profile (T3, T4, TSH)", short: "Thyroid", aliases: ["thyroid", "tft", "t3 t4 tsh"],
    category: "thyroid", tube: "gold", sample: BLOOD, preparation: NONE, reportTime: "Next day", homeAllowed: true,
    about: "Measures three hormones linked to your thyroid.", includes: ["Total T3", "Total T4", "TSH"],
  },
  lft: {
    name: "Liver function test (LFT)", short: "Liver (LFT)", aliases: ["liver", "lft", "sgpt", "sgot", "bilirubin", "jaundice"],
    category: "liver", tube: "gold", sample: BLOOD, preparation: NONE, reportTime: "Same day", homeAllowed: true,
    about: "Measures enzymes and proteins linked to your liver.", includes: ["Bilirubin", "SGOT (AST)", "SGPT (ALT)", "Alkaline phosphatase", "Total protein", "Albumin"],
  },
  ggt: {
    name: "GGT", short: "GGT", aliases: ["gamma gt", "liver enzyme"],
    category: "liver", tube: "gold", sample: BLOOD, preparation: NONE, reportTime: "Same day", homeAllowed: true,
    about: "Measures one enzyme linked to your liver and bile ducts.", includes: ["Gamma-glutamyl transferase"],
  },
  lipid: {
    name: "Cholesterol (lipid profile)", short: "Cholesterol", aliases: ["cholesterol", "lipid", "triglycerides", "hdl", "ldl", "heart"],
    category: "blood", tube: "gold", sample: BLOOD, preparation: FAST, reportTime: "Same day", homeAllowed: true,
    about: "Measures the fats in your blood.", includes: ["Total cholesterol", "HDL", "LDL", "Triglycerides", "VLDL"],
  },
  kft: {
    name: "Kidney function test (KFT)", short: "Kidney (KFT)", aliases: ["kidney", "rft", "renal", "kft", "urea"],
    category: "kidney", tube: "gold", sample: BLOOD, preparation: NONE, reportTime: "Same day", homeAllowed: true,
    about: "Measures waste and salts that your kidneys control.", includes: ["Urea", "Creatinine", "Uric acid", "Sodium", "Potassium", "Chloride"],
  },
  creatinine: {
    name: "Creatinine", short: "Creatinine", aliases: ["kidney", "serum creatinine", "egfr"],
    category: "kidney", tube: "gold", sample: BLOOD, preparation: NONE, reportTime: "Same day", homeAllowed: true,
    about: "Measures one waste product that your kidneys remove.", includes: ["Serum creatinine", "Estimated GFR"],
  },
  vitd: {
    name: "Vitamin D", short: "Vitamin D", aliases: ["vit d", "25 hydroxy", "sunshine vitamin"],
    category: "vitamins", tube: "gold", sample: BLOOD, preparation: NONE, reportTime: "Next day", homeAllowed: true,
    about: "Measures the vitamin D stored in your body.", includes: ["25-hydroxy vitamin D"],
  },
  vitb12: {
    name: "Vitamin B12", short: "Vitamin B12", aliases: ["b12", "cobalamin"],
    category: "vitamins", tube: "gold", sample: BLOOD, preparation: NONE, reportTime: "Next day", homeAllowed: true,
    about: "Measures the vitamin B12 in your blood.", includes: ["Vitamin B12"],
  },
  iron: {
    name: "Iron studies", short: "Iron", aliases: ["iron", "ferritin", "tibc", "anaemia", "anemia"],
    category: "vitamins", tube: "gold", sample: BLOOD, preparation: "Morning sample preferred. " + FAST, reportTime: "Next day", homeAllowed: true,
    about: "Measures the iron in your blood and how it is carried.", includes: ["Serum iron", "TIBC", "Transferrin saturation"],
  },
  urine: {
    name: "Urine routine", short: "Urine routine", aliases: ["urine", "urine test", "urinalysis", "urine re"],
    category: "urine", tube: "cup", sample: "Urine, first morning sample preferred", preparation: "Collect midstream urine in the clean container from the lab.", reportTime: "Same day", homeAllowed: true,
    about: "Checks urine for sugar, protein and cells.", includes: ["Colour and clarity", "pH", "Protein", "Glucose", "Microscopy"],
  },
  urineculture: {
    name: "Urine culture", short: "Urine culture", aliases: ["urine infection", "uti", "urine c/s"],
    category: "urine", tube: "cup", sample: "Urine, collected at the lab", preparation: "Tell the lab if you are taking antibiotics. Collect midstream urine in the sterile container from the lab.", reportTime: "2 to 3 days", homeAllowed: false,
    about: "Looks for bacteria that grow in a urine sample.", includes: ["Culture", "Sensitivity, if bacteria grow"],
  },
});

export type TestId = keyof typeof catalogue;
export const testIds = Object.keys(catalogue) as TestId[];
