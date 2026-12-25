import type { SiteConfig, WorkDay } from "./types.ts";

const lunch = [{ start: "13:30", end: "14:30" }];
const full: WorkDay = { start: "10:00", end: "19:00", breaks: lunch };
const late: WorkDay = { start: "12:00", end: "20:00", breaks: [{ start: "16:00", end: "16:30" }] };

/** This clinic's name, colours, dentists, prices and times. Change only this file to rebrand the website. */
export const brand: SiteConfig = {
  id: "neelam",
  domain: null,
  demo: true,
  name: "Neelam Dental Care",
  shortName: "Neelam",
  bookingPrefix: "NDC",
  tagline: "What does your tooth need today?",
  logo: null,
  colours: { brand: "#0b5578", gum: "#bfe2f3", mint: "#fbeccb", background: "#fbfdfe", text: "#0d2532", border: "#d3e0e7" },
  font: "lexend",
  home: "close-up",
  city: "Surat",
  phone: null,
  whatsapp: null,
  email: null,
  address: ["Demo address, Ground Floor", "Sample Road, Adajan", "Surat 395009"],
  parking: "Cars and two-wheelers can park in the basement.",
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
      "Neelam Dental Care is a fictional clinic, made to show how a dental website can work.",
      "Your own story goes here: who started the clinic, what you care about and which areas you serve.",
    ],
    facilities: ["Three treatment rooms", "Waiting area with a corner for children", "Digital X-ray, when the dentist needs one", "Pay by UPI, card or cash"],
    accessibility: ["On the ground floor", "A ramp at the entrance", "Space for a wheelchair in one treatment room"],
    hygiene: ["The clinic describes here how it cleans and sterilises instruments", "What is changed between patients, such as gloves and covers", "How treatment rooms are cleaned during the day"],
  },
  urgent: {
    approved: false,
    call: "Call the clinic for strong pain, a swelling, a knocked-out tooth or an injury. Do not wait for an online reply.",
    emergency: "Go to the nearest hospital emergency department now, or call 112, for severe swelling of the face or neck, difficulty breathing or swallowing, or bleeding that does not stop.",
  },
  dentists: [
    {
      id: "neelam", name: "Dr Neelam Desai", qualification: null, registration: null, languages: ["Gujarati", "Hindi", "English"],
      work: "Sees adults and children for check-ups, fillings and gum care.",
      treats: ["consultation", "cleaning", "filling", "root-canal", "extraction", "crown", "whitening", "children"],
      week: [null, full, full, full, full, full, { ...full, end: "16:00" }], leave: [], photo: null,
    },
    {
      id: "rohan", name: "Dr Rohan Mistry", qualification: null, registration: null, languages: ["Gujarati", "English"],
      work: "Works on replacing and straightening teeth, and also does check-ups.",
      treats: ["consultation", "cleaning", "filling", "root-canal", "extraction", "crown", "implant", "braces", "whitening"],
      week: [null, late, null, late, late, late, { start: "11:00", end: "19:00", breaks: lunch }], leave: [], photo: null,
    },
  ],
  slotStep: 30,
  daysShown: 14,
  leadMinutes: 120,
  treatments: {
    consultation: { minutes: 30, price: { kind: "from", rupees: 400 } },
    cleaning: { minutes: 30, price: { kind: "from", rupees: 900 } },
    filling: { minutes: 45, price: { kind: "from", rupees: 1000 } },
    "root-canal": { minutes: 60, price: { kind: "from", rupees: 3500 } },
    crown: { minutes: 45, price: { kind: "from", rupees: 4000 } },
    extraction: { minutes: 30, price: { kind: "from", rupees: 700 } },
    implant: { minutes: 30, price: { kind: "consult" } },
    braces: { minutes: 45, price: { kind: "consult" } },
    whitening: { minutes: 60, price: { kind: "from", rupees: 5500 } },
    children: { minutes: 30, price: null },
  },
};
