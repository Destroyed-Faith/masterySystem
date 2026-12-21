/**
 * Character sheet tab parts: each tab is its own ApplicationV2 render part, but
 * lives inside the frame part's scroll body. These helpers keep the DOM identical
 * to the former single template:
 *  - before the frame is replaced, tabs that are not re-rendered are lifted out
 *    (so they survive with their DOM, listeners and scroll position);
 *  - after the swap, every tab element is moved into its slot in the frame.
 */

/** Detach the tab parts that are not part of this render. */
export function liftKeptTabParts(
  content: ParentNode,
  renderedParts: Record<string, unknown> | null | undefined,
  tabPartIds: readonly string[],
): Map<string, HTMLElement> {
  const kept = new Map<string, HTMLElement>();
  if (!renderedParts || !('shell' in renderedParts)) return kept;
  for (const partId of tabPartIds) {
    if (renderedParts[partId]) continue;
    const el = content.querySelector(`[data-application-part="${partId}"]`) as HTMLElement | null;
    if (el) {
      kept.set(partId, el);
      el.remove();
    }
  }
  return kept;
}

/**
 * Put each tab part (freshly rendered or kept) where it belongs: into its
 * `[data-ms-tab-slot]` in a new frame, or in place of an older copy. The second
 * case covers a Foundry version that only looks for prior parts among the
 * window's direct children and therefore appended the new tab instead of
 * replacing the nested old one.
 */
export function slotTabParts(
  content: ParentNode,
  tabPartIds: readonly string[],
  kept: Map<string, HTMLElement>,
  renderedParts?: Record<string, unknown> | null,
): void {
  for (const partId of tabPartIds) {
    const fresh = renderedParts?.[partId];
    const el =
      (fresh instanceof HTMLElement ? fresh : null) ??
      kept.get(partId) ??
      (content.querySelector(`[data-application-part="${partId}"]`) as HTMLElement | null);
    if (!el) continue;
    const slot = content.querySelector(`[data-ms-tab-slot="${partId}"]`);
    if (slot && slot !== el) {
      slot.replaceWith(el);
    } else {
      const older = Array.from(content.querySelectorAll(`[data-application-part="${partId}"]`)).filter(
        (node) => node !== el,
      );
      if (older.length) {
        older[0].replaceWith(el);
        older.slice(1).forEach((node) => node.remove());
      }
    }
  }
}
