export function PageIntro({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 max-w-2xl md:mb-10">
      <h1 className="heading md:text-5xl">{title}</h1>
      {children && <p className="mt-3 text-lg leading-snug text-muted-foreground">{children}</p>}
    </div>
  );
}
