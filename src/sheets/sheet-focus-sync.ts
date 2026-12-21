/**
 * Keep the focused field (and text the user has not submitted yet) across a
 * sheet re-render. The sheet swaps its whole part HTML; without this, focus
 * and in-progress typing were lost whenever another update arrived.
 */

export type FocusedFieldState = {
  name: string;
  index: number;
  textLike: boolean;
  /** Text typed but not yet submitted (keep it); false once the change was sent. */
  unsaved: boolean;
  value: string;
  selectionStart: number | null;
  selectionEnd: number | null;
};

/** CSS.escape with a fallback for environments without it (tests). */
function cssEscape(value: string): string {
  const css = (globalThis as any).CSS;
  if (typeof css?.escape === 'function') return css.escape(value);
  return value.replace(/["\\]/g, '\\$&');
}

const TEXT_INPUT_TYPES = new Set(['', 'text', 'number', 'search', 'email', 'url', 'tel', 'password']);

/** Remember the named form field that has focus inside `content` (sheet part DOM). */
export function captureFocusedField(content: HTMLElement | null): FocusedFieldState | null {
  if (typeof document === 'undefined' || !content) return null;
  const active = document.activeElement as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
  if (!active || !content.contains(active)) return null;
  const name = (active as any).name;
  if (!name || !/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return null;
  const same = Array.from(content.querySelectorAll(`[name="${cssEscape(name)}"]`));
  const textLike =
    active.tagName === 'TEXTAREA' ||
    (active.tagName === 'INPUT' && TEXT_INPUT_TYPES.has(String((active as HTMLInputElement).type || '').toLowerCase()));
  let selectionStart: number | null = null;
  let selectionEnd: number | null = null;
  try {
    selectionStart = (active as HTMLInputElement).selectionStart ?? null;
    selectionEnd = (active as HTMLInputElement).selectionEnd ?? null;
  } catch {
    /* number inputs throw on selection access */
  }
  const value = String((active as HTMLInputElement).value ?? '');
  const rendered = String((active as HTMLInputElement).defaultValue ?? '');
  const submitted = (active as HTMLElement).dataset?.msSubmittedValue;
  return {
    name,
    index: Math.max(0, same.indexOf(active)),
    textLike,
    unsaved: textLike && value !== rendered && value !== submitted,
    value,
    selectionStart,
    selectionEnd,
  };
}

/** Re-focus that field after a render; text the user was still typing is kept. */
export function restoreFocusedField(content: HTMLElement | null, state: FocusedFieldState | null): void {
  if (!state || !content) return;
  const same = content.querySelectorAll(`[name="${cssEscape(state.name)}"]`);
  const el = (same[state.index] ?? same[0]) as HTMLInputElement | HTMLTextAreaElement | undefined;
  if (!el || (el as HTMLInputElement).disabled) return;
  // Only text the user has not submitted yet: a submitted value comes back from
  // the document (possibly corrected, e.g. clamped) and must win.
  if (state.unsaved && el.value !== state.value) el.value = state.value;
  try {
    el.focus({ preventScroll: true });
    if (state.textLike && state.selectionStart != null && typeof el.setSelectionRange === 'function') {
      el.setSelectionRange(state.selectionStart, state.selectionEnd ?? state.selectionStart);
    }
  } catch {
    /* focus / selection not supported for this field */
  }
}
