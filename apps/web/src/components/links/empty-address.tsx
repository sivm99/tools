/** The bare outline of a link, before there is one. */
export const EmptyAddress = ({ children }: { children: string }) => (
  <div className="rise w-full max-w-xl text-center">
    <svg
      viewBox="0 0 480 170"
      className="w-full overflow-visible text-accent"
      fill="none"
      aria-hidden
    >
      <rect
        x="1"
        y="1"
        width="478"
        height="52"
        rx="12"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="7 5"
      />
      <path
        d="M22 27h92M126 27h118M256 27h88M356 27h102"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.35"
      />
      <path
        d="M68 53C68 92 60 84 60 122M185 53c0 39-5 31-5 69M300 53c0 39 0 31 0 69M407 53c0 39 13 31 13 69"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.6"
      />
      {[8, 128, 248, 368].map((x) => (
        <rect
          key={x}
          x={x}
          y="122"
          width="104"
          height="46"
          rx="10"
          fill="var(--surface)"
          stroke="var(--line)"
          strokeWidth="1.5"
        />
      ))}
    </svg>
    <p className="mt-6 text-[15px] text-muted">{children}</p>
  </div>
);
