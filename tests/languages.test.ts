import { describe, expect, it } from 'vitest';
import {
  ECHO_LOCKED_LANGUAGES,
  LANGUAGES,
  getEchoLockedLanguage,
  normalizeKnownLanguages,
  resolveLanguageKey,
} from '../src/utils/languages.js';

describe('Languages of the Known Realms (Homebrewery)', () => {
  it('lists the nine canon languages in Regelwerk order', () => {
    expect(LANGUAGES.map((l) => l.name)).toEqual([
      'Common Tongue',
      'Arcane',
      'Demonic',
      'Celestial',
      'Dwarvish',
      'The First',
      'Lyrian',
      'Draconic',
      'Mustelic',
    ]);
  });

  it('locks Sentinels to Mustelic and Lyrians to Lyrian', () => {
    expect(getEchoLockedLanguage('sentinels')).toBe('mustelic');
    expect(getEchoLockedLanguage('lyrians')).toBe('lyrian');
    expect(ECHO_LOCKED_LANGUAGES.dragonborn).toBe('draconic');
    expect(ECHO_LOCKED_LANGUAGES.dwarfs).toBe('dwarvish');
  });

  it('migrates legacy Infernal / Elorian / Elvish keys', () => {
    expect(resolveLanguageKey('infernal')).toBe('demonic');
    expect(resolveLanguageKey('elorian')).toBe('lyrian');
    expect(resolveLanguageKey('elvish')).toBe('lyrian');
    const n = normalizeKnownLanguages(['common', 'infernal', 'elorian'], 'sentinels');
    expect(n.cleaned).toEqual(['common', 'demonic', 'lyrian', 'mustelic']);
    expect(n.lockedKey).toBe('mustelic');
  });

  it('still locks legacy elorians echo key to Lyrian language', () => {
    expect(getEchoLockedLanguage('elorians')).toBe('lyrian');
  });
});
