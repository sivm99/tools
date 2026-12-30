/** The same question as in search.css: is there a mouse, and so most likely a keyboard? */
export const isDesktop = () =>
  window.matchMedia("(hover: hover) and (pointer: fine) and (width >= 48rem)")
    .matches;
