/** Someone's pointer with their name on it. */
export const PointerMark = ({
  color,
  name,
}: {
  color: string;
  name: string;
}) => (
  <>
    <svg
      className="block overflow-visible"
      height="20"
      viewBox="0 0 20 20"
      width="20"
    >
      {/* a drop-shadow filter reaches outside its box, and browsers left bits of the pointer behind */}
      <path
        d="M1 2.5l5.2 16 3-6.8 6.8-3z"
        fill="#000"
        opacity="0.25"
        stroke="#000"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="M1 1l5.2 16 3-6.8 6.8-3z"
        fill={color}
        stroke="#fff"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
    <span
      className="absolute top-4 left-3.5 max-w-40 truncate rounded-md px-1.5 py-0.5"
      style={{ background: color }}
    >
      {name}
    </span>
  </>
);
