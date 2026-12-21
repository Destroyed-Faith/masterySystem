/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest';
import { captureFocusedField, restoreFocusedField } from '../src/sheets/sheet-focus-sync';

function part(html: string): HTMLElement {
  const el = document.createElement('section');
  el.innerHTML = html;
  document.body.innerHTML = '';
  document.body.appendChild(el);
  return el;
}

describe('sheet re-render keeps the focused field', () => {
  it('keeps unsaved typing and the caret when another update re-renders', () => {
    const content = part('<input name="system.bio.notes" value="Old">');
    const input = content.querySelector('input')!;
    input.focus();
    input.value = 'Old plus typing';
    input.setSelectionRange(5, 5);
    const state = captureFocusedField(content);
    expect(state?.unsaved).toBe(true);
    // The render swaps the part HTML (value from the document is still "Old").
    content.innerHTML = '<input name="system.bio.notes" value="Old">';
    restoreFocusedField(content, state);
    const fresh = content.querySelector('input')!;
    expect(document.activeElement).toBe(fresh);
    expect(fresh.value).toBe('Old plus typing');
    expect(fresh.selectionStart).toBe(5);
  });

  it('a submitted value comes back from the document (e.g. clamped)', () => {
    const content = part('<input name="system.attributes.might.value" type="number" value="4">');
    const input = content.querySelector('input')!;
    input.focus();
    input.value = '999';
    input.dataset.msSubmittedValue = '999'; // change event fired → form submitted
    const state = captureFocusedField(content);
    expect(state?.unsaved).toBe(false);
    content.innerHTML = '<input name="system.attributes.might.value" type="number" value="10">';
    restoreFocusedField(content, state);
    const fresh = content.querySelector('input') as HTMLInputElement;
    expect(fresh.value).toBe('10');
    expect(document.activeElement).toBe(fresh);
  });

  it('refocuses checkboxes without touching their state, and ignores unnamed fields', () => {
    const content = part('<input type="checkbox" name="hide.move" checked><input id="x">');
    (content.querySelector('[name="hide.move"]') as HTMLInputElement).focus();
    const state = captureFocusedField(content);
    expect(state?.textLike).toBe(false);
    content.innerHTML = '<input type="checkbox" name="hide.move"><input id="x">';
    restoreFocusedField(content, state);
    const box = content.querySelector('[name="hide.move"]') as HTMLInputElement;
    expect(box.checked).toBe(false);
    expect(document.activeElement).toBe(box);

    (content.querySelector('#x') as HTMLInputElement).focus();
    expect(captureFocusedField(content)).toBeNull();
  });
});
