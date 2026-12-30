import { Link } from "@tanstack/react-router";

import { type Section, SECTIONS } from "@/lib/catalog";

import { catchFiles } from "./drop";
import { offers, useHome } from "./home-store";
import { Hub } from "./hub";
import { Mini } from "./minis";
import { TitleBlock } from "./title-block";
import { ToolNode } from "./tool-node";
import { elastic } from "./wires/elastic";
import { wire, Wires } from "./wires/wires";

import "./home.css";

/** What can be done with the dropped file stays lit on the board; the rest steps back. */
const board = (element: HTMLElement | null) => {
  if (!element) return;
  const stops = [
    elastic(element),
    catchFiles(element),
    wire((show) => {
      const follow = () => {
        const paths = offers(useHome.getState().dropped).map(
          (tool) => tool.path,
        );
        for (const node of element.querySelectorAll<HTMLElement>("[data-tool]"))
          node.dataset.off = String(
            paths.length > 0 && !paths.includes(node.dataset.tool!),
          );
        show(paths);
      };
      follow();
      return useHome.subscribe(follow);
    })(element),
  ];
  return () => {
    for (const stop of stops) stop?.();
  };
};

const SectionArea = ({ section }: { section: Section }) => (
  <section
    data-section={section.id}
    aria-labelledby={`${section.id}-title`}
    className={`area-${section.id} area`}
  >
    <h2
      id={`${section.id}-title`}
      className="mb-1.5 font-display text-xl leading-none font-semibold"
    >
      <Link
        to={`/${section.id}` as "/pdf"}
        className="inline-flex min-h-9 items-center text-accent hover:underline"
      >
        {section.name}
      </Link>
    </h2>
    <Link
      to={`/${section.id}` as "/pdf"}
      tabIndex={-1}
      aria-hidden
      className="mini block"
    >
      <Mini id={section.id} />
    </Link>
    <ul className="tools">
      {section.tools.map((tool) => (
        <ToolNode
          key={tool.path}
          tool={tool}
          full={section.tools.length === 1}
        />
      ))}
    </ul>
  </section>
);

export const HomePage = () => (
  <div ref={board} className="board group/board">
    <Wires />
    <div className="area-hub">
      <h1 className="font-display text-[clamp(2.7rem,1.3rem+5.6vw,5.6rem)] leading-[0.94] font-semibold tracking-[-0.045em] text-balance">
        Put it on the canvas.
      </h1>
      <p className="mt-4 mb-6 max-w-[34rem] text-[17px] leading-relaxed text-muted md:mt-5 md:mb-8">
        Merge a PDF, shrink a photo, trace a logo, design a QR code, shorten a
        link or sketch an idea. Every tool is on this page.
      </p>
      <Hub />
    </div>
    {SECTIONS.map((section) => (
      <SectionArea key={section.id} section={section} />
    ))}
    <TitleBlock />
  </div>
);
