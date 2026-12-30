const FACTS = [
  ["Price", "Free"],
  ["Account", "None"],
  ["Files", "Deleted when the job ends"],
  ["Passwords", "Never part of the link"],
  ["Offline", "Still opens. Jobs wait until you are back online"],
  ["Settings", "In the address, so any tool can be bookmarked as you left it"],
] as const;

const link =
  "inline-flex min-h-11 items-center font-medium underline decoration-accent decoration-2 underline-offset-4 hover:text-accent";

/** The box in the corner of every technical drawing: what this is and who drew it. */
export const TitleBlock = () => (
  <footer className="note self-end border bg-surface/80 text-[15px]">
    <dl className="grid grid-cols-2">
      {FACTS.map(([name, value]) => (
        <div
          key={name}
          className="border-b px-3.5 py-2.5 odd:border-r nth-[n+5]:col-span-2 nth-[n+5]:border-r-0"
        >
          <dt className="text-[13px] text-muted">{name}</dt>
          <dd className="leading-snug">{value}</dd>
        </div>
      ))}
    </dl>
    <p className="flex flex-wrap items-center gap-x-5 px-3.5 py-1">
      <span>
        Drawn by{" "}
        <a href="https://hishivam.com/" rel="author" className={link}>
          Shivam Shukla
        </a>
      </span>
      <a href="https://hishivam.com/projects/tools/" className={link}>
        How it is built
      </a>
      <a href="https://github.com/sivm99/tools" className={link}>
        Source on GitHub
      </a>
    </p>
  </footer>
);
