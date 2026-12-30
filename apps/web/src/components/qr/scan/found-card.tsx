import { Link } from "@tanstack/react-router";
import { ExternalLink, Eye, PenLine, TriangleAlert } from "lucide-react";

import { CopyButton } from "@/components/links/copy-button";
import { buttonClass } from "@/components/ui/button";

import { TYPE_INFO } from "../content/types";
import { type LinkLook, lookAtLink } from "../read/look-at-link";
import type { Code } from "../read/read-codes";
import { type Row, understand } from "../read/understand";

const Value = ({ row }: { row: Row }) => (
  <div className="flex items-start gap-2 border-t py-2 first:border-t-0">
    <dl className="min-w-0 flex-1 self-center">
      <dt className="text-[13px] text-muted">{row.label}</dt>
      <dd className="text-[15px] break-words whitespace-pre-wrap">
        {row.secret ? (
          <details className="group">
            <summary className="inline-flex min-h-10 list-none items-center gap-2 font-medium text-accent group-open:hidden [&::-webkit-details-marker]:hidden">
              <Eye className="size-4" aria-hidden />
              Show it
            </summary>
            <span className="font-mono select-all">{row.value}</span>
          </details>
        ) : (
          row.value
        )}
      </dd>
    </dl>
    <CopyButton
      text={row.value}
      look="ghost"
      className="size-11 shrink-0 px-0"
      aria-label={`Copy ${row.label.toLowerCase()}`}
    />
  </div>
);

const LinkPreview = ({ look }: { look: LinkLook }) => (
  <div className="grid gap-3">
    <p className="rounded-control border bg-bg p-3 font-mono text-sm leading-relaxed break-all text-muted">
      {look.before}
      <b className="rounded bg-accent-soft px-1 py-0.5 font-semibold text-fg">
        {look.domain}
      </b>
      {look.after}
    </p>
    {look.warnings.length ? (
      <ul className="grid gap-1.5 text-sm">
        {look.warnings.map((warning) => (
          <li key={warning} className="flex gap-2 leading-snug">
            <TriangleAlert
              className="mt-px size-4 shrink-0 text-links"
              aria-hidden
            />
            {warning}
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-muted">
        Look before you open: the marked name is the real site.
      </p>
    )}
    <div className="flex gap-2">
      <a
        href={look.href}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass("primary", "min-w-0 flex-1")}
      >
        <ExternalLink aria-hidden />
        <span className="truncate">Open {look.domain}</span>
      </a>
      <CopyButton
        text={look.href}
        className="size-11 px-0"
        aria-label="Copy link"
      />
    </div>
  </div>
);

const NOTES: Partial<Record<string, string>> = {
  upi: "Check the name with the person before you pay. To pay, scan it in your payment app.",
  crypto: "Check the address with the person. Payments can't be taken back.",
};

/** What one code says. All of it is a stranger's text: only http and https links can be opened. */
export function FoundCard({ code, number }: { code: Code; number?: number }) {
  const found = understand(code.text);
  const { icon: Icon, label } = TYPE_INFO[found.type];
  const look = found.type === "website" ? lookAtLink(code.text) : null;
  const note = NOTES[found.type];
  return (
    <section className="grid gap-3 border-t pt-4 first:border-t-0 first:pt-0">
      <h2 className="flex items-center gap-2.5 font-display text-lg font-semibold">
        <span className="grid size-9 place-items-center rounded-control bg-accent-soft text-accent">
          <Icon className="size-[18px]" aria-hidden />
        </span>
        {label}
        {number && (
          <span className="ml-auto font-mono text-sm text-muted">{number}</span>
        )}
      </h2>
      {look ? (
        <LinkPreview look={look} />
      ) : (
        <div>
          {found.rows.map((row) => (
            <Value key={row.label} row={row} />
          ))}
        </div>
      )}
      {note && <p className="text-sm leading-snug text-muted">{note}</p>}
      <Link
        to="/qr/create"
        search={found.again}
        className={buttonClass("plain")}
      >
        <PenLine aria-hidden />
        Make this code again
      </Link>
      {found.type === "wifi" && (
        <p className="text-[13px] leading-snug text-muted">
          The password isn't carried over. Copy it first.
        </p>
      )}
    </section>
  );
}
