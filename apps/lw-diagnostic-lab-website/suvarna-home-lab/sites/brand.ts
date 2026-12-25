import { demoPhotos } from "./demo-photos.ts";
import type { SiteConfig } from "./types.ts";

/** This lab's name, colours, prices and details. Change only this file to rebrand the website. */
export const brand: SiteConfig = {
  id: "suvarna",
  domain: null,
  demo: true,
  name: "Suvarna Home Lab",
  shortName: "Suvarna",
  bookingPrefix: "SHL",
  tagline: "Pick a time. We come to your door.",
  logo: null,
  colours: { brand: "#f2a900" },
  font: "baloo",
  hero: "slots",
  city: "Nashik",
  areas: [
    { name: "Nashik City", pin: "422001" },
    { name: "Nashik Road", pin: "422101" },
    { name: "Panchavati", pin: "422003" },
    { name: "Indira Nagar", pin: "422009" },
  ],
  phone: null,
  whatsapp: null,
  email: null,
  address: ["Demo address, Shop 4", "Sample Road, Panchavati", "Nashik 422003"],
  mapUrl: null,
  hours: [
    { open: "07:00", close: "13:00" },
    { open: "07:00", close: "20:00" },
    { open: "07:00", close: "20:00" },
    { open: "07:00", close: "20:00" },
    { open: "07:00", close: "20:00" },
    { open: "07:00", close: "20:00" },
    { open: "07:00", close: "20:00" },
  ],
  social: [],
  photos: demoPhotos("collection"),
  about: {
    story: [
      "Suvarna Home Lab is a fictional lab, made to show how a lab website can work.",
      "Your own story goes here: who started the lab, who checks the reports and which areas you serve.",
    ],
    team: [
      { name: "Your pathologist", role: "Name and qualification, supplied by the lab" },
      { name: "Your collection team", role: "Names or photos, shared with permission" },
    ],
    registration: "Registration details will be added here once the lab confirms them.",
  },
  collectionFee: 50,
  slots: {
    home: { starts: ["06:30", "07:30", "08:30", "09:30", "10:30", "16:30"], minutes: 60, capacity: 3, days: [0, 1, 2, 3, 4, 5, 6] },
    lab: { starts: ["07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "16:00", "17:00", "18:00", "19:00"], minutes: 60, capacity: 6, days: [0, 1, 2, 3, 4, 5, 6] },
  },
  bookingLeadMinutes: 60,
  prices: {
    cbc: 320, esr: 120, bloodgroup: 150, ptinr: 350, fbs: 80, rbs: 80, hba1c: 450, gtt: 350, tsh: 250, thyroid: 480,
    lft: 600, ggt: 250, lipid: 550, kft: 650, creatinine: 180, vitd: 1200, vitb12: 900, iron: 700, urine: 150, urineculture: 650,
  },
  popular: ["cbc", "fbs", "hba1c", "thyroid", "lipid", "vitd"],
  packages: [
    { id: "basic", name: "Basic check", summary: "Blood count, sugar and urine", tests: ["cbc", "fbs", "urine"], price: 450 },
    { id: "sugar", name: "Sugar check", summary: "For people keeping an eye on sugar", tests: ["fbs", "hba1c", "creatinine", "lipid"], price: 999 },
    { id: "vitamin", name: "Vitamin check", summary: "Vitamin D, B12 and iron", tests: ["vitd", "vitb12", "iron"], price: 2299 },
    { id: "full", name: "Full body check", summary: "Eight common tests in one visit", tests: ["cbc", "fbs", "hba1c", "thyroid", "lft", "kft", "lipid", "urine"], price: 2499 },
  ],
};
