# Tools

PDF, image, SVG, QR, link and drawing tools at `https://tools.hishivam.com`. Public, no accounts. Files are never kept; only drawings people share are. The code is the documentation: this file holds only what it can't say, and is the only `.md` in the repo.

- `engine/crates/engine`: Rust binary `tools-engine` (lopdf edits, hayro renders, krilla writes, vtracer traces, rqrr reads QR). One process per job: JSON on stdin, files in a folder, JSON on stdout.
- `engine/crates/preview`: hayro as WASM, draws page previews in the browser.
- `apps/api`: Bun + Elysia (port 4310). Images go through `Bun.Image`, everything else through the engine.
- Shared drawings: model in `api/src/lib/draw` (also used by the web), live rooms in `api/src/lib/draw-server`, SQLite in `DATA_DIR`. Removed after a year unopened.
- `apps/web`: Vite, React 19, TanStack Router/Query/Form (port 3310, proxies `/api`).

```bash
bun run dev            # builds the engine, then api + web
bun run check          # size + lint + format + typecheck; `bun run lint:fix` fixes
bun run test           # api and web; `bun run test:engine` for Rust
```

## Finding things

| Looking for | Where |
| --- | --- |
| A tool's options (URL, API and engine use the same ones) | `api/src/lib/tools/{pdf,image,svg,links}.ts` |
| A PDF operation | `engine/crates/engine/src/ops/<tool>.rs` |
| Who may call, rate limits | `api/src/pre-processor.ts`, `visitor-service.ts` |
| A tool's page | `web/src/routes/<section>.<tool>.tsx`, parts in `components/<section>/` |
| The list of tools, names, search words | `web/src/lib/catalog.ts` |
| Layout, stage, drop zone, run button | `web/src/components/workbench/` |
| Form fields | `web/src/components/forms/` |

## Adding a tool

1. Options as a zod object where every field has a default, in `api/src/lib/tools/`.
2. An entry in `catalog.ts`.
3. A route with `...toolSearch(schema)`, `head: toolHead(path)` and `useToolForm(schema)`. Copy `routes/image.compress.tsx`.
4. Its help in `lib/help/topics/`, its title and description in `lib/seo/heads.ts`, questions in `lib/seo/questions.ts`. The page's About section, its static HTML (`scripts/pages.tsx`), sitemap and JSON-LD come from these.

## Deploying

A push to `main` is checked, then deployed to hishivam by `.github/workflows/ci.yml`. The site has four parts (`web`, `api`, `engine`, `nginx`), and only those whose sources differ from what is live go out: `scripts/parts.sh` lists the sources of each. A new top-level path that a part needs has to be added there. By hand: `bun run deploy [part…]`, `--changed`, `--rollback <part>`.

## Rules

- **Every setting is in the URL**, so any tool can be bookmarked as it stands. Passwords and Wi-Fi keys never are: they live in component or store memory and travel in the `secrets` form field.
- Uploaded files are never stored: a job's folder is deleted when it ends, and neither names nor contents are logged.
- Uploads are hostile. PDFs are only opened by the engine process (time, memory and CPU limits), never inside the API. Uploaded SVG is only ever shown through `<img>`, never put in the page's DOM.
- Photos lose EXIF (it holds the location) on the way into a PDF: `jpeg_privacy.rs`.
- `clientKey` trusts only nginx's `X-Real-IP`. The API is one process: rate limits and slots are in memory.
- The API is for this site only. There is no public API here; that is u4-services.
- UPI is a QR code or a copyable ID, never a `upi://` link: NPCI blocks those.
- `Bun.Image` can't open HEIC or AVIF on Linux: the browser turns them into PNG first (`image-intake.ts`).

## Writing code

- Files stay under 300 lines. A route is layout; logic goes in hooks, plain modules or components.
- Avoid `useState` and `useEffect`: settings live in the URL form, server data in Query, files in `files-store`, drag and pan in ref callbacks that return a cleanup.
- Prefer the platform: `<dialog>`, popovers, native inputs, canvas, `OffscreenCanvas`, `BarcodeDetector`. Ask before adding a dependency.
- Colours come from the tokens in `styles.css`. `--accent` is the section's colour. Inputs are 16px or more, or Safari zooms in.
- Words on screen are plain and short. Errors say what to do next.
- No comments that restate code.
