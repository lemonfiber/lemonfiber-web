/**
 * Two controls drawn over each other, as run in the page.
 *
 * A box wider than the column it stands in runs over the one beside it without
 * taking the page sideways, so nothing else here sees it. Only controls of one
 * part of the page are held to each other: a bar that stays put while the page
 * scrolls under it is over whatever is there, and is meant to be.
 */
export const OVERLAPPING = () => {
  const PART = "section, article, dialog, header, nav";
  const controls = [
    ...document.querySelectorAll("a[href], button, input, select, textarea"),
  ].filter((one) => one.getClientRects().length > 0);
  const named = (one) =>
    `${one.tagName.toLowerCase()} “${(one.labels?.[0] ?? one).textContent.trim().slice(0, 40)}”`;
  const over = [];
  controls.forEach((one, at) => {
    const box = one.getBoundingClientRect();
    for (const other of controls.slice(at + 1)) {
      if (one.contains(other) || one.closest(PART) !== other.closest(PART)) {
        continue;
      }
      const beside = other.getBoundingClientRect();
      const wide =
        Math.min(box.right, beside.right) - Math.max(box.left, beside.left);
      const high =
        Math.min(box.bottom, beside.bottom) - Math.max(box.top, beside.top);
      if (wide > 1 && high > 1) {
        over.push(
          `${named(one)} runs ${String(Math.round(wide))}px over ${named(other)}`,
        );
      }
    }
  });
  return over;
};
