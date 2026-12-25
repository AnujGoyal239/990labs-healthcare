/* Drawings that stand in until the clinic supplies its own photos. */

const steel = "#8d9aa2";

export const RoomScene = ({ className }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 640 420" preserveAspectRatio="xMidYMid slice" className={className}>
    <rect width="640" height="420" fill="var(--mint)" /><rect y="318" width="640" height="102" fill="var(--gum)" />
    <rect x="52" y="52" width="176" height="150" rx="10" fill="#fff" /><path d="M52 160 Q96 116 140 150 T228 138 V192 Q228 202 218 202 H62 Q52 202 52 192Z" fill="#a9d6c6" /><path d="M140 52 V202 M52 126 H228" stroke="var(--mint)" strokeWidth="7" />
    <path d="M470 0 V66 L392 118" fill="none" stroke={steel} strokeWidth="11" strokeLinejoin="round" /><path d="M346 118 L420 96 L432 134 L360 154Z" fill="#fff" stroke={steel} strokeWidth="5" strokeLinejoin="round" /><path d="M362 156 L430 136 L470 226 L330 250Z" fill="#fff" opacity=".45" />
    <path d="M250 214 Q236 190 262 184 L292 180 Q306 180 312 194 L356 268 H482 Q506 268 506 290 V296 H346 Q326 296 316 280Z" fill="var(--brand)" /><path d="M254 210 L316 282 Q324 296 346 296 H506" fill="none" stroke="var(--brand-hover)" strokeWidth="9" strokeLinecap="round" />
    <path d="M396 298 V346 M340 352 H456" stroke={steel} strokeWidth="15" strokeLinecap="round" />
    <rect x="534" y="206" width="78" height="126" rx="9" fill="#fff" /><path d="M534 244 H612 M534 284 H612" stroke="var(--border)" strokeWidth="4" /><path d="M526 200 H620" stroke={steel} strokeWidth="9" strokeLinecap="round" /><path d="M556 194 V172 M572 194 V162 M588 194 V178" stroke={steel} strokeWidth="5" strokeLinecap="round" />
    <path d="M96 334 L104 288 H156 L164 334Z" fill="var(--brand)" /><path d="M130 290 C126 246 98 238 86 226 C90 262 108 282 130 290 C126 246 140 222 160 208 C166 246 152 278 130 290Z" fill="#4f8f78" />
  </svg>
);

export const ReceptionScene = ({ className }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 480 320" preserveAspectRatio="xMidYMid slice" className={className}>
    <rect width="480" height="320" fill="var(--gum)" /><rect y="252" width="480" height="68" fill="var(--brand)" />
    <circle cx="380" cy="70" r="33" fill="#fff" /><path d="M380 50 V70 L395 80" fill="none" stroke="var(--text)" strokeWidth="5" strokeLinecap="round" />
    <rect x="196" y="146" width="244" height="112" rx="10" fill="#fff" /><rect x="184" y="134" width="268" height="18" rx="9" fill="var(--text)" /><rect x="304" y="86" width="74" height="48" rx="6" fill="var(--mint)" stroke="var(--text)" strokeWidth="5" />
    <g transform="translate(250 206) scale(.62)"><path d="M-27 -20 C-30 -38 -12 -42 0 -35 C12 -42 30 -38 27 -20 C25 -6 22 2 20 14 C18 30 15 42 10 42 C4 42 6 20 0 20 C-6 20 -4 42 -10 42 C-15 42 -18 30 -20 14 C-22 2 -25 -6 -27 -20Z" fill="var(--gum)" /></g>
    <rect x="36" y="186" width="116" height="50" rx="14" fill="var(--mint)" /><rect x="36" y="136" width="28" height="100" rx="13" fill="var(--mint)" /><path d="M52 236 V262 M138 236 V262" stroke="var(--text)" strokeWidth="8" strokeLinecap="round" />
    <circle cx="106" cy="168" r="20" fill="var(--brand)" /><circle cx="99" cy="149" r="8" fill="var(--brand)" /><circle cx="114" cy="149" r="8" fill="var(--brand)" />
  </svg>
);

export const HygieneScene = ({ className }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 480 320" preserveAspectRatio="xMidYMid slice" className={className}>
    <rect width="480" height="320" fill="var(--mint)" />
    <rect x="58" y="72" width="364" height="190" rx="26" fill="#fff" stroke={steel} strokeWidth="7" /><rect x="82" y="96" width="316" height="142" rx="13" fill="#eef4f2" />
    <g stroke={steel} strokeWidth="9" strokeLinecap="round" fill="none"><path d="M134 218 V150" /><path d="M204 218 V136 L220 120" /><path d="M264 218 V138 Q264 118 284 122" /></g><circle cx="134" cy="132" r="19" fill="var(--mint)" stroke={steel} strokeWidth="7" />
    <rect x="316" y="118" width="60" height="98" rx="9" fill="var(--gum)" /><path d="M316 142 H376" stroke="#fff" strokeWidth="5" strokeDasharray="8 6" /><path d="M334 178 l9 10 l17 -20" fill="none" stroke="var(--brand)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** A drawn person, never a real dentist. `n` changes the hair and the background. */
export const DentistArt = ({ n, className, whole = false }: { n: number; className?: string; /** Shows the whole drawing, for wide spaces. */ whole?: boolean }) => {
  const skin = ["#c98d68", "#b97b57", "#d8a27d"][n % 3]!;
  return (
    <svg aria-hidden viewBox="0 0 240 250" preserveAspectRatio={whole ? "xMidYMax meet" : "xMidYMax slice"} className={className} style={{ background: n % 2 ? "var(--tint-strong)" : "var(--gum)" }}>
      {n % 2 === 0 && <path d="M70 100 C60 36 180 36 170 100 C174 140 178 168 170 190 H70 C62 168 66 140 70 100Z" fill="#2a1a1c" />}
      <path d="M30 250 C32 202 76 184 120 184 C164 184 208 202 210 250Z" fill="#fff" /><path d="M96 184 L120 216 L144 184 V160 H96Z" fill={skin} /><path d="M92 186 L118 230 M148 186 L122 230" stroke="var(--brand)" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="120" cy="116" rx="40" ry="48" fill={skin} />
      {n % 2 === 0 ? <path d="M80 108 C82 72 108 66 122 70 C146 66 160 84 161 110 C146 100 132 88 126 78 C114 94 96 104 80 108Z" fill="#2a1a1c" /> : <><path d="M78 104 C72 54 168 50 162 104 C158 86 146 80 120 82 C96 80 84 86 78 104Z" fill="#241a1a" /><path d="M82 122 C84 162 104 168 120 168 C136 168 156 162 158 122 C152 144 140 146 120 144 C100 146 88 144 82 122Z" fill="#241a1a" /></>}
      <path d="M103 116 v5 M137 116 v5" stroke="var(--text)" strokeWidth="6" strokeLinecap="round" /><path d="M106 137 Q120 149 134 137" fill="none" stroke={n % 2 ? "#fff" : "var(--text)"} strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
};
