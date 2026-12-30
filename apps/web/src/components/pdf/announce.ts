let region: HTMLElement | null = null;

/** Tells screen readers what just happened. */
export function announce(text: string) {
  if (!region) {
    region = document.createElement("div");
    region.className = "sr-only";
    region.setAttribute("aria-live", "polite");
    document.body.append(region);
  }
  region.textContent = text;
}
