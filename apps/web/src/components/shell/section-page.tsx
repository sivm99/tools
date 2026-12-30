import { Mini } from "@/components/home/minis";
import { ToolNode } from "@/components/home/tool-node";
import { wire, Wires } from "@/components/home/wires/wires";
import { type SectionId, SECTIONS } from "@/lib/catalog";

import { MadeBy } from "./made-by";

import "@/components/home/home.css";

/** /pdf, /image and so on: the section's own drawing, wired to every tool it has. */
export function SectionPage({ id }: { id: SectionId }) {
  const section = SECTIONS.find((s) => s.id === id)!;
  return (
    <div
      ref={wire()}
      data-section={id}
      data-few={section.tools.length < 4}
      className="section-board"
    >
      <Wires ids={[id]} />
      <header className="self-end">
        <h1 className="font-display text-[clamp(2.7rem,1.3rem+5vw,5rem)] leading-[0.94] font-semibold tracking-[-0.045em]">
          {section.name.replace(/s$/, "")} tools
        </h1>
        <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted md:text-lg">
          {section.does}
        </p>
      </header>
      <Mini
        id={id}
        className={id === "qr" ? "mx-auto w-full max-w-100" : undefined}
      />
      <ul className="section-tools">
        {section.tools.map((tool) => (
          <ToolNode key={tool.path} tool={tool} full />
        ))}
      </ul>
      <MadeBy className="col-span-full text-sm text-muted" />
    </div>
  );
}
