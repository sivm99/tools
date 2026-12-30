/** Stands in for a PDF that can't be opened. */
export const TornPage = () => (
  <div className="rise m-auto grid justify-items-center gap-6 py-10 text-center">
    <svg
      viewBox="0 0 160 210"
      aria-hidden
      className="w-40 overflow-visible"
      fill="#fff"
      stroke="var(--accent)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <path d="M4 4h112l40 40v52l-22 10-26-14-24 18-28-14-26 14L4 98z" />
      <path d="M116 4v40h40" fill="none" />
      <g transform="rotate(-5 80 160) translate(-5 10)">
        <path d="M4 112l26 12 26-14 28 14 24-18 26 14 22-10v90H4z" />
      </g>
      <path
        d="M24 34h60M24 50h84M24 66h70"
        stroke="#0b0f14"
        strokeOpacity=".22"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M26 158l78-7M27 174l98-9"
        stroke="#0b0f14"
        strokeOpacity=".22"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
    <p className="font-display text-xl font-semibold">
      This PDF is damaged. Let's see what can be saved.
    </p>
  </div>
);
