/** Small scenes for the two places a sample can be taken. */
export function HomeArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 100" className={className}>
      <path d="M4 92h112" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
      <path d="M22 46h58v46H22Z" fill="var(--tint-strong)" />
      <path d="M14 50 51 18l37 32Z" fill="var(--brand)" />
      <rect x="42" y="60" width="20" height="32" rx="2" fill="var(--text)" /><circle cx="57" cy="77" r="2" fill="var(--surface)" />
      <rect x="28" y="58" width="10" height="11" rx="1.5" fill="#ffd879" /><rect x="66" y="58" width="10" height="11" rx="1.5" fill="#ffd879" />
      <rect x="84" y="66" width="28" height="24" rx="4" fill="#d8434b" /><path d="M92 66v-5a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v5" fill="none" stroke="var(--text)" strokeWidth="3" /><path d="M98 72v12M92 78h12" stroke="#fff" strokeWidth="4" />
    </svg>
  );
}

export function LabArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 100" className={className}>
      <path d="M4 92h112" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
      <rect x="18" y="26" width="84" height="66" rx="3" fill="var(--tint-strong)" /><rect x="12" y="16" width="96" height="18" rx="4" fill="var(--brand)" />
      <rect x="28" y="46" width="40" height="30" rx="2" fill="var(--surface)" /><rect x="76" y="50" width="18" height="42" rx="2" fill="var(--text)" />
      {[["#a98fd0", 34], ["#dba520", 45], ["#6db3dc", 56]].map(([c, x]) => <g key={x}><rect x={x} y="51" width="7" height="6" rx="1.5" fill={String(c)} /><path d={`M${Number(x) + 1} 57h5v12a2.5 2.5 0 0 1-5 0Z`} fill={String(c)} opacity=".45" /></g>)}
    </svg>
  );
}

/** A phone showing a finished report. The lines are shapes, not real results. */
export function ReportArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 160 190" className={className}>
      <path d="M22 190V22A16 16 0 0 1 38 6h84a16 16 0 0 1 16 16v168Z" fill="var(--text)" />
      <path d="M31 190V26a10 10 0 0 1 10-10h78a10 10 0 0 1 10 10v164Z" fill="var(--surface)" />
      <rect x="31" y="16" width="98" height="38" fill="var(--brand)" /><circle cx="80" cy="66" r="19" fill="#2f9e5b" stroke="var(--surface)" strokeWidth="5" /><path d="m71 66 7 7 12-14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {[["#a98fd0", 100, 52], ["#7f8a91", 124, 38], ["#dba520", 148, 60], ["#6db3dc", 172, 44]].map(([c, y, w]) => <g key={y}><rect x="41" y={Number(y) - 7} width="14" height="14" rx="4" fill={String(c)} /><rect x="62" y={Number(y) - 4} width={w} height="8" rx="4" fill="var(--tint-strong)" /></g>)}
    </svg>
  );
}
