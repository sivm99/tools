import { tokenize } from "./highlight";
import "./highlight.css";

/** Colours the text with highlight ranges, so the page keeps one text node however long the code is. */
function paint(code: HTMLElement | null) {
  const text = code?.firstChild;
  if (!text || !CSS.highlights) return;
  const groups = Object.groupBy(
    tokenize(text.textContent ?? ""),
    (t) => t.kind,
  );
  const names = Object.entries(groups).map(([kind, tokens]) => {
    const ranges = tokens.map(({ start, end }) => {
      const range = new Range();
      range.setStart(text, start);
      range.setEnd(text, end);
      return range;
    });
    CSS.highlights.set(`code-${kind}`, new Highlight(...ranges));
    return `code-${kind}`;
  });
  return () => {
    for (const name of names) CSS.highlights.delete(name);
  };
}

const MAX_SHOWN = 200_000;

export const CodeView = ({
  code,
  title,
  wrap,
}: {
  code: string;
  title: string;
  wrap?: boolean;
}) => (
  <figure className="panel min-w-0 overflow-hidden">
    <figcaption className="flex items-center justify-between gap-3 border-b px-4 py-2.5 font-mono text-xs text-muted">
      {title}
      <span className="tabular-nums">
        {code.length.toLocaleString()} characters
      </span>
    </figcaption>
    <pre
      tabIndex={0}
      className="max-h-[46dvh] overflow-auto overscroll-contain p-4 font-mono text-[13px] leading-relaxed data-wrap:break-all data-wrap:whitespace-pre-wrap"
      data-wrap={wrap || undefined}
    >
      <code key={code} ref={paint}>
        {code.length > MAX_SHOWN ? `${code.slice(0, MAX_SHOWN)}…` : code}
      </code>
    </pre>
  </figure>
);
