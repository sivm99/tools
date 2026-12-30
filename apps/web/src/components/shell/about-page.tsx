import { Link } from "@tanstack/react-router";

import { AboutTool, type LinkTo } from "./about-tool";

const RouterLink: LinkTo = ({ to, ...props }) => (
  <Link to={to as "/"} {...props} />
);

export default ({ path }: { path: string }) => (
  <AboutTool path={path} To={RouterLink} />
);
