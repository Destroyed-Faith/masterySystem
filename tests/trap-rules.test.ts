import { describe, expect, it } from 'vitest';
import {
  isTrapHexFree,
  mustRemoveTrapBeforePlacing,
  pathHexKeys,
  readTrapRecords,
  trapLimit,
  trapStartsHidden,
  trapVisibleTo,
  trapsAlongPath,
  trapsSurvivingCombatEnd,
  type TrapRecord,
} from '../src/combat/trap-rules';

function trap(id: string, key: string, sceneId = 's1', extra: Partial<TrapRecord> = {}): TrapRecord {
  return readTrapRecords([{ id, key, sceneId, powerName: id, ...extra }])[0]!;
}

/** 1 cell = 100 px, key = column index on row 0. */
const toKey = (p: { x: number; y: number }) => `${Math.floor(p.x / 100)},${Math.floor(p.y / 100)}`;

describe('trap limits and placement', () => {
  it('at most MR traps, at least one', () => {
    expect(trapLimit(0)).toBe(1);
    expect(trapLimit(3)).toBe(3);
    const own = [trap('a', '1,0'), trap('b', '2,0')];
    expect(mustRemoveTrapBeforePlacing(own, 2)).toBe(true);
    expect(mustRemoveTrapBeforePlacing(own, 3)).toBe(false);
  });

  it('never on an occupied or already trapped hex', () => {
    expect(isTrapHexFree('1,0', new Set(['1,0']), new Set())).toBe(false);
    expect(isTrapHexFree('2,0', new Set(), new Set(['2,0']))).toBe(false);
    expect(isTrapHexFree('3,0', new Set(), new Set())).toBe(true);
  });
});

describe('visibility', () => {
  it('pre-combat traps are hidden, seen by GM and owner only', () => {
    expect(trapStartsHidden(false)).toBe(true);
    expect(trapStartsHidden(true)).toBe(false);
    const hidden = trap('h', '1,0', 's1', { hidden: true });
    expect(trapVisibleTo(hidden, { isGM: false, isOwner: false })).toBe(false);
    expect(trapVisibleTo(hidden, { isGM: true, isOwner: false })).toBe(true);
    expect(trapVisibleTo(hidden, { isGM: false, isOwner: true })).toBe(true);
  });
});

describe('path triggering', () => {
  it('pulling an enemy over two traps triggers both in path order', () => {
    const keys = pathHexKeys(
      [
        { x: 450, y: 50 },
        { x: 50, y: 50 },
      ],
      toKey,
      20,
    );
    expect(keys).toEqual(['3,0', '2,0', '1,0', '0,0']);
    const hit = trapsAlongPath(keys, [trap('far', '1,0'), trap('near', '3,0'), trap('off', '5,5')]);
    expect(hit.map((t) => t.id)).toEqual(['near', 'far']);
  });

  it('the origin hex never triggers', () => {
    const keys = pathHexKeys([{ x: 150, y: 50 }, { x: 250, y: 50 }], toKey, 20);
    expect(keys).toEqual(['2,0']);
  });
});

describe('combat end', () => {
  it('removes every trap on that scene', () => {
    const left = trapsSurvivingCombatEnd([trap('a', '1,0', 's1'), trap('b', '1,0', 's2')], 's1');
    expect(left.map((t) => t.id)).toEqual(['b']);
  });
});
