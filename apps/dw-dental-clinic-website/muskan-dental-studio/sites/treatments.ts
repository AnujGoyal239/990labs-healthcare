export type GroupId = "pain" | "routine" | "straighten" | "replace" | "cosmetic" | "children";
export type TreatmentId = "consultation" | "cleaning" | "filling" | "root-canal" | "crown" | "extraction" | "implant" | "braces" | "whitening" | "children";

export const groups: Record<GroupId, { name: string; ask: string; line: string }> = {
  pain: { name: "Pain or urgent concern", ask: "Something hurts", line: "The dentist first finds the cause, then explains the choices." },
  routine: { name: "Routine care", ask: "A check-up or clean", line: "Regular visits help find small problems early." },
  straighten: { name: "Straighten teeth", ask: "Straighter teeth", line: "Braces or clear aligners move teeth a little at a time." },
  replace: { name: "Replace teeth", ask: "A missing or weak tooth", line: "A crown covers a weak tooth. An implant can hold a new one." },
  cosmetic: { name: "Cosmetic", ask: "Whiter teeth", line: "The dentist checks your teeth and gums before any whitening." },
  children: { name: "Children", ask: "A visit for my child", line: "Shorter visits, at your child's pace, with you in the room." },
};
export const groupIds = Object.keys(groups) as GroupId[];

export interface Treatment {
  group: GroupId;
  /** Plain name first, clinical name as supporting text. */
  name: string;
  clinical: string;
  line: string;
  what: string;
  when: string[];
  visit: string[];
  questions: [ask: string, answer: string][];
}

/** General information only. The clinic's dentist must review it before launch. */
export const treatments: Record<TreatmentId, Treatment> = {
  consultation: {
    group: "routine", name: "Dental check-up", clinical: "Consultation and oral examination",
    line: "The dentist looks at your teeth and gums and answers your questions.",
    what: "A check-up is a careful look at your teeth, gums and mouth. The dentist tells you what they see and what, if anything, needs doing.",
    when: ["You have not seen a dentist for some time", "Something feels different and you are not sure why", "You want a price or a second opinion"],
    visit: ["You tell the dentist what you have noticed.", "The dentist looks at your teeth and gums. An X-ray may be suggested if it is needed.", "You hear the choices, the time they take and the cost before you decide anything."],
    questions: [["Will treatment start on the same day?", "Only if you agree and there is time. Many people have the check-up first and book treatment for another day."], ["What should I bring?", "Bring a list of your medicines, and any earlier dental X-rays you have."]],
  },
  cleaning: {
    group: "routine", name: "Teeth cleaning", clinical: "Scaling and polishing",
    line: "Removes the hard layer that brushing cannot reach.",
    what: "Plaque can harden into tartar, which a toothbrush cannot remove. The dentist lifts it away with a small tool and then polishes the teeth.",
    when: ["Your gums bleed when you brush", "You can feel a rough, hard layer near the gums", "Your dentist suggested regular cleaning"],
    visit: ["The dentist checks your teeth and gums.", "Tartar is removed. You can raise your hand at any time to pause.", "The teeth are polished, and you get advice for brushing at home."],
    questions: [["Will my teeth feel sensitive?", "Some people notice cold drinks more for a few days. Tell the clinic if it goes on longer."], ["How often do I need this?", "It differs from person to person. The dentist will suggest a time after looking at your gums."]],
  },
  filling: {
    group: "routine", name: "Tooth filling", clinical: "Dental restoration",
    line: "Repairs a hole in a tooth so that you can use it as usual.",
    what: "Decay can leave a hole in a tooth. The dentist removes the decayed part and fills the space with a material shaped to match the tooth.",
    when: ["The dentist finds a cavity", "A piece of tooth or an old filling has broken", "Food often gets stuck in one place"],
    visit: ["The dentist checks how deep the hole is.", "The area can be numbed. The decayed part is then removed.", "The filling is placed, shaped and checked against your bite."],
    questions: [["When can I eat?", "It depends on the material and on whether the area is numb. The dentist tells you before you leave."], ["Can the filling match my tooth?", "Tooth-coloured materials are common. Ask which ones suit your tooth."]],
  },
  "root-canal": {
    group: "pain", name: "Treat an infected tooth", clinical: "Root canal treatment",
    line: "Cleans the inside of a tooth when the nerve is infected or badly damaged.",
    what: "When the soft inside of a tooth is infected, the dentist may be able to clean it, seal it and keep the tooth. A crown is often placed afterwards.",
    when: ["The dentist finds deep decay or infection", "A tooth stays painful after something hot or cold", "A tooth has been badly knocked or cracked"],
    visit: ["The dentist examines the tooth, usually with an X-ray.", "The area is numbed, and the inside of the tooth is cleaned and sealed.", "The tooth is closed. The dentist explains if a crown is needed."],
    questions: [["Does it take one visit?", "Sometimes one, sometimes more. The dentist can tell you after examining the tooth."], ["What if I leave it?", "An infection does not usually go away by itself. Ask the dentist about your choices and their risks."]],
  },
  extraction: {
    group: "pain", name: "Remove a tooth", clinical: "Tooth extraction",
    line: "Considered when a tooth cannot be repaired, or has no room to grow.",
    what: "Taking out a tooth is considered when it is too damaged to repair, or when it is causing problems for the teeth around it.",
    when: ["The dentist says the tooth cannot be saved", "A wisdom tooth is causing trouble", "Teeth need more space before straightening"],
    visit: ["The dentist checks the tooth and asks about your health and medicines.", "The area is numbed and the tooth is removed.", "You get written advice about eating, cleaning and when to call."],
    questions: [["What should I tell the dentist?", "Mention every medicine you take, any allergy, and any health condition, at the clinic. Do not write them on this website."], ["Do I need to replace the tooth?", "It depends on which tooth it is. The dentist will explain the choices."]],
  },
  crown: {
    group: "replace", name: "Cover a weak tooth", clinical: "Dental crown",
    line: "A tooth-shaped cap that covers and supports a damaged tooth.",
    what: "A crown fits over a tooth that is cracked, worn or weak. It is made to the shape of your tooth.",
    when: ["A tooth is cracked or has a very large filling", "After some root canal treatments", "A tooth is badly worn"],
    visit: ["The tooth is shaped, and a mould or scan is taken.", "You usually leave with a temporary cover.", "On a later visit the crown is checked, adjusted and fixed in place."],
    questions: [["How many visits does it take?", "Usually two or more, because the crown is made to fit you."], ["Which material is best?", "It depends on the tooth, your bite and your budget. The dentist will explain the difference."]],
  },
  implant: {
    group: "replace", name: "Replace a missing tooth", clinical: "Dental implant",
    line: "A small post in the jaw that can hold a new tooth.",
    what: "An implant is a small metal post placed in the jawbone. Once the bone has healed around it, a new tooth can be fixed on top.",
    when: ["You have lost one or more teeth", "You do not want a removable denture", "The dentist confirms that your gums and bone are suitable"],
    visit: ["The dentist checks your mouth, your health and scans of the bone.", "If it suits you, the post is placed on a planned day.", "After healing, which often takes months, the new tooth is fitted."],
    questions: [["Is an implant right for everyone?", "No. It depends on your bone, gums, health and habits such as smoking. A bridge or denture may suit you better."], ["Why is there no fixed price?", "The work differs from person to person. You get a written cost after the examination."]],
  },
  braces: {
    group: "straighten", name: "Straighten teeth", clinical: "Braces or clear aligners",
    line: "Moves teeth slowly with braces or clear aligners.",
    what: "Braces are fixed to the teeth. Aligners are clear trays that you take out to eat. Both use gentle pressure over many months.",
    when: ["Teeth are crowded, or have gaps", "The upper and lower teeth do not meet well", "Cleaning between crowded teeth is hard"],
    visit: ["The dentist checks your teeth and bite, and may take photos and scans.", "You see the choices, the likely time and the cost.", "If you go ahead, you visit regularly so that progress can be checked."],
    questions: [["Am I too old for braces?", "Many adults have treatment. Healthy teeth and gums matter more than age."], ["Braces or aligners?", "Some movements need braces. The dentist can say which would work for your teeth."]],
  },
  whitening: {
    group: "cosmetic", name: "Whiten teeth", clinical: "Professional teeth whitening",
    line: "Lightens natural teeth after the dentist has checked them.",
    what: "Whitening uses a gel to lighten the colour of natural teeth. It does not change the colour of crowns, fillings or dentures.",
    when: ["Your teeth have darkened from tea, coffee or age", "Your teeth and gums are healthy", "The dentist agrees that whitening suits you"],
    visit: ["The dentist checks your teeth and notes the starting shade.", "Your gums are protected and the gel is applied.", "You get advice on food and drink for the next few days."],
    questions: [["How white will my teeth get?", "Results differ, and nobody can promise a shade. The dentist can tell you what is realistic."], ["Will it last?", "The colour changes again over time, sooner with tea, coffee or tobacco."]],
  },
  children: {
    group: "children", name: "Children's dental visit", clinical: "Paediatric dentistry",
    line: "A gentle first look, with time to get used to the chair.",
    what: "The dentist checks how your child's teeth are growing, talks about brushing and food, and deals with small problems early.",
    when: ["Your child has a first tooth, or is about one year old", "You see a dark spot, or your child says a tooth hurts", "A tooth has been knocked"],
    visit: ["Your child meets the dentist and tries the chair.", "The dentist counts and checks the teeth while you stay close.", "You talk about brushing, food and the next visit."],
    questions: [["What should I tell my child?", "Keep it simple: the dentist will count your teeth. Try not to use words like pain or needle."], ["Can I stay in the room?", "Yes. A parent or guardian should stay with the child."]],
  },
};
export const treatmentIds = Object.keys(treatments) as TreatmentId[];
export const isTreatment = (v: unknown): v is TreatmentId => typeof v === "string" && Object.hasOwn(treatments, v);
export const inGroup = (g: GroupId) => treatmentIds.filter((t) => treatments[t].group === g);
