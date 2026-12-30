/** On every page: who made it, and the way to the rest of the work. */
export const MadeBy = ({ className }: { className?: string }) => (
  <p className={className}>
    Made by{" "}
    <a
      href="https://hishivam.com/"
      rel="author"
      className="font-medium text-fg underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
    >
      Shivam Shukla
    </a>
    .{" "}
    <a
      href="https://hishivam.com/projects/tools/"
      className="underline underline-offset-4 hover:text-fg"
    >
      How it is built
    </a>
  </p>
);
