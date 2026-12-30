import type { ShortLink } from "$/lib/tools/links";
import { zLinkRequest } from "$/lib/tools/links";
import { useSelector } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Trash2 } from "lucide-react";

import { check, toUrl } from "@/components/qr/content/fields";
import { Notice } from "@/components/ui/notice";
import { RunButton } from "@/components/workbench/run-button";
import { Stage } from "@/components/workbench/stage";
import { Workbench } from "@/components/workbench/workbench";
import { useToolForm } from "@/hooks/use-tool-form";
import { getJson, postJson } from "@/lib/api";

import { CopyButton } from "./copy-button";
import { LinkResult } from "./link-result";
import { useRecentLinks } from "./recent-links";
import { zShorten } from "./schemas";
import { Squeeze } from "./squeeze";

const OTHERS = [
  { to: "/links/clean", name: "Clean a link", does: "Often shorter already" },
  {
    to: "/links/utm",
    name: "Campaign link",
    does: "Know where clicks come from",
  },
  { to: "/qr/create", name: "QR code", does: "No typing at all" },
] as const;

const ComingSoon = () => (
  <div className="grid gap-3">
    <div>
      <h2 className="font-display text-lg font-semibold">
        Short links are coming
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        n3y.in isn't connected yet. Until then, these work today:
      </p>
    </div>
    <ul className="grid gap-1.5">
      {OTHERS.map(({ to, name, does }) => (
        <li key={to}>
          <Link
            to={to}
            className="group flex min-h-14 items-center justify-between gap-3 rounded-control border bg-bg px-3.5 py-2 transition-colors hover:border-accent"
          >
            <span>
              <span className="block text-sm font-medium">{name}</span>
              <span className="block text-[13px] text-muted">{does}</span>
            </span>
            <ArrowRight
              className="size-4 text-accent transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

function Recent() {
  const { links, clear } = useRecentLinks();
  if (!links.length) return null;
  return (
    <section className="border-t pt-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Made in this browser</h2>
        <button
          type="button"
          onClick={clear}
          className="flex min-h-10 items-center gap-1.5 rounded-control px-2 text-[13px] text-muted hover:text-danger"
        >
          <Trash2 className="size-4" aria-hidden />
          Clear
        </button>
      </div>
      <ul>
        {links.map(({ shortUrl, url }) => (
          <li key={shortUrl} className="flex items-center gap-2 py-1">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-mono text-sm">
                {shortUrl.replace(/^https?:\/\//, "")}
              </span>
              <span className="block truncate text-[13px] text-muted">
                {url}
              </span>
            </span>
            <CopyButton
              text={shortUrl}
              look="ghost"
              className="size-11 px-0"
              aria-label={`Copy ${shortUrl}`}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LinkShortener() {
  const form = useToolForm(zShorten);
  const { url, slug } = useSelector(form.store, (s) => s.values);
  const status = useQuery({
    queryKey: ["links-status"],
    queryFn: ({ signal }) =>
      getJson<{ ready: boolean }>("/links/status", signal),
  });
  const make = useMutation({
    mutationFn: (request: { url: string; slug: string }) =>
      postJson<ShortLink>("/links", request),
    onSuccess: useRecentLinks.getState().add,
  });

  const long = toUrl(url);
  const request = zLinkRequest.safeParse({ url: long, slug });
  const isCurrent =
    make.variables?.url === long && make.variables?.slug === slug.trim();
  const made = isCurrent ? make.data : undefined;
  const ready = status.data?.ready === true;
  const comingSoon = status.data?.ready === false;

  return (
    <Workbench
      settings={
        comingSoon ? (
          <>
            <ComingSoon />
            <Recent />
          </>
        ) : (
          <>
            <Notice error={status.error} />
            <p className="text-sm leading-relaxed text-muted">
              Leave the ending empty for a random one. A short link always goes
              to the same page.
            </p>
            <Recent />
          </>
        )
      }
      action={
        made ? (
          <LinkResult url={made.shortUrl} shorten={false} />
        ) : (
          <>
            <Notice error={isCurrent ? make.error : null} />
            <RunButton
              path="/links"
              busy={make.isPending}
              disabled={!ready || !request.success}
              onClick={() => request.success && make.mutate(request.data)}
            >
              Shorten it
            </RunButton>
          </>
        )
      }
    >
      <fieldset
        disabled={comingSoon}
        className="grid gap-4 px-1 transition-opacity disabled:opacity-55 sm:grid-cols-[minmax(0,1fr)_15rem]"
      >
        <form.AppField name="url" validators={{ onChange: check.url }}>
          {(f) => (
            <f.TextField
              label="Long link"
              type="url"
              mono
              maxLength={2048}
              autoCapitalize="none"
              placeholder="https://"
            />
          )}
        </form.AppField>
        <form.AppField
          name="slug"
          validators={{ onChange: zLinkRequest.shape.slug.unwrap() }}
        >
          {(f) => (
            <f.TextField
              label="Your ending (optional)"
              mono
              maxLength={40}
              autoCapitalize="none"
              spellCheck={false}
              placeholder="diwali-sale"
            />
          )}
        </form.AppField>
      </fieldset>
      <Stage>
        <Squeeze
          long={long ?? url}
          slug={slug.trim()}
          shortUrl={made?.shortUrl ?? null}
        />
      </Stage>
    </Workbench>
  );
}
