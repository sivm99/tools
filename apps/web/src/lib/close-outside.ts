/** `closedby="any"` for browsers that don't know it. A ref for the dialog. */
export function closeOutside(dialog: HTMLDialogElement | null) {
  if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
  const onClick = (e: MouseEvent) => {
    const box = dialog.getBoundingClientRect();
    const isInside =
      e.clientX >= box.left &&
      e.clientX <= box.right &&
      e.clientY >= box.top &&
      e.clientY <= box.bottom;
    if (e.target === dialog && !isInside) dialog.close();
  };
  dialog.addEventListener("click", onClick);
  return () => dialog.removeEventListener("click", onClick);
}
