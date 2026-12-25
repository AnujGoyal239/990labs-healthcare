import type { SiteConfig, WorkDay } from "./types.ts";

const lunch = [{ start: "13:30", end: "14:30" }];
const full: WorkDay = { start: "10:00", end: "19:00", breaks: lunch };
const late: WorkDay = { start: "12:00", end: "20:00", breaks: [{ start: "16:00", end: "16:30" }] };

/** This clinic's name, colours, dentists, prices and times. Change only this file to rebrand the website. */
export const brand: SiteConfig = {
  id: "muskan",
  domain: null,
  demo: true,
  name: "Muskan Dental Studio",
  shortName: "Muskan",
  bookingPrefix: "MDS",
  tagline: "What would you like to change about your smile?",
  logo: null,
  colours: { brand: "#7a2244", gum: "#f4b8b0", mint: "#cfeae2", background: "#fffdfb", text: "#2e1420", border: "#e6d5d3" },
  font: "bricolage",
  home: "smile",
  city: "Indore",
  phone: null,
  whatsapp: null,
  email: null,
  address: ["Demo address, First Floor", "Sample Road, New Palasia", "Indore 452001"],
  parking: "Two-wheelers can park in front. Cars can park in the lane behind the building.",
  mapUrl: null,
  hours: [
    null,
    { open: "10:00", close: "20:00" }, { open: "10:00", close: "20:00" }, { open: "10:00", close: "20:00" },
    { open: "10:00", close: "20:00" }, { open: "10:00", close: "20:00" }, { open: "10:00", close: "19:00" },
  ],
  social: [],
  photos: { room: null, reception: null, hygiene: null },
  clinic: {
    story: [
      "Muskan Dental Studio is a fictional clinic, made to show how a dental website can work.",
      "Your own story goes here: who started the clinic, what you care about and which areas you serve.",
    ],
    facilities: ["Two treatment rooms", "Waiting area with a corner for children", "Digital X-ray, when the dentist needs one", "Pay by UPI, card or cash"],
    accessibility: ["Lift from the ground floor", "A step of about 10 cm at the entrance. Call and someone will help", "Space for a wheelchair in one treatment room"],
    hygiene: ["The clinic describes here how it cleans and sterilises instruments", "What is changed between patients, such as gloves and covers", "How treatment rooms are cleaned during the day"],
  },
  urgent: {
    approved: false,
    call: "Call the clinic for strong pain, a swelling, a knocked-out tooth or an injury. Do not wait for an online reply.",
    emergency: "Go to the nearest hospital emergency department now, or call 112, for severe swelling of the face or neck, difficulty breathing or swallowing, or bleeding that does not stop.",
  },
  dentists: [
    {
      id: "asha", name: "Dr Asha Verma", qualification: null, registration: null, languages: ["Hindi", "English"],
      work: "Sees adults and children for check-ups, fillings and gum care.",
      treats: ["consultation", "cleaning", "filling", "root-canal", "extraction", "crown", "whitening", "children"],
      week: [null, full, full, full, full, full, { ...full, end: "16:00" }], leave: [], photo: null,
    },
    {
      id: "kabir", name: "Dr Kabir Sethi", qualification: null, registration: null, languages: ["Hindi", "English", "Punjabi"],
      work: "Works on replacing and straightening teeth, and also does check-ups.",
      treats: ["consultation", "cleaning", "filling", "root-canal", "extraction", "crown", "implant", "braces", "whitening"],
      week: [null, late, null, late, late, late, { start: "11:00", end: "19:00", breaks: lunch }], leave: [], photo: null,
    },
  ],
  slotStep: 30,
  daysShown: 14,
  leadMinutes: 120,
  treatments: {
    consultation: { minutes: 30, price: { kind: "from", rupees: 300 } },
    cleaning: { minutes: 30, price: { kind: "from", rupees: 800 } },
    filling: { minutes: 45, price: { kind: "from", rupees: 1000 } },
    "root-canal": { minutes: 60, price: { kind: "from", rupees: 3500 } },
    crown: { minutes: 45, price: { kind: "from", rupees: 4000 } },
    extraction: { minutes: 30, price: { kind: "from", rupees: 700 } },
    implant: { minutes: 30, price: { kind: "consult" } },
    braces: { minutes: 45, price: { kind: "consult" } },
    whitening: { minutes: 60, price: { kind: "from", rupees: 5000 } },
    children: { minutes: 30, price: null },
  },
};
