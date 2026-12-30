import { MapDialog } from "@/components/map/map-dialog";
import { Search } from "@/components/search/search";

import "@/components/search/search.css";

/** Search, the map and the list of shortcuts: reachable from every page. */
export const CommandMenu = () => (
  <>
    <Search />
    <MapDialog />
  </>
);
