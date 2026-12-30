import { House } from "lucide-react";

import { SECTIONS } from "@/lib/catalog";

import { MapLink } from "./node";

const HOME = { path: "/", name: "All tools", icon: House };

/** The map for a narrow screen: a branch per section, one under the other. */
export const Tree = ({
  here,
  lit,
}: {
  here: string;
  lit: readonly string[] | null;
}) => (
  <nav
    aria-label="All tools"
    className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))]"
  >
    <div className="mb-3 md:w-1/3">
      <MapLink item={HOME} here={here} off={!!lit} />
    </div>
    <div className="gap-8 md:columns-3">
      {SECTIONS.map((section) => {
        const { id } = section;
        const tools = section.tools.filter(({ path }) => path !== `/${id}`);
        const isOff = (path: string) => !!lit && !lit.includes(path);
        return (
          <section
            key={id}
            data-section={id}
            aria-label={section.name}
            className="map-tree mb-6 break-inside-avoid"
          >
            <MapLink
              item={{ ...section, path: `/${id}` }}
              here={here}
              off={isOff(`/${id}`) && tools.every(({ path }) => isOff(path))}
              strong
            />
            {tools.length > 0 && (
              <ul>
                {tools.map((tool) => (
                  <li key={tool.path}>
                    <MapLink item={tool} here={here} off={isOff(tool.path)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  </nav>
);
