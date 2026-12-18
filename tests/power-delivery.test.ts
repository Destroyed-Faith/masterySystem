import { describe, expect, it } from 'vitest';
import {
  allowedDeliveriesForTemplate,
  deliveryChoicesForItem,
  deliveryUpdateData,
  effectivePowerDelivery,
  initialDeliveryForNewPower,
  learnableDeliveries,
  powerNeedsDeliveryChoice,
  resolvePowerDelivery,
  summarizeOwnedDeliveries,
} from '../src/utils/power-delivery';

function active(templateId: string, extra: Record<string, unknown> = {}, id = 'p1') {
  return { id, type: 'power', system: { category: 'active', templateId, ...extra } };
}

const pc = { type: 'character' };
const npc = { type: 'npc' };

describe('allowed deliveries', () => {
  it('Spell only for Ranged, Trap only for Melee, Martial for all', () => {
    expect(allowedDeliveriesForTemplate('active-ranged-single-attack')).toEqual(['martial', 'spell']);
    expect(allowedDeliveriesForTemplate('active-melee-single-attack')).toEqual(['martial', 'trap']);
    expect(allowedDeliveriesForTemplate('active-utility-thing')).toEqual(['martial']);
    expect(allowedDeliveriesForTemplate('active-mental-control')).toEqual(['spell']);
    expect(allowedDeliveriesForTemplate('passive-armor')).toEqual([]);
  });
});

describe('resolve / migration', () => {
  it('adopts isSpell and single-option templates; asks for ambiguous ones', () => {
    expect(resolvePowerDelivery(active('active-ranged-x', { isSpell: true }))).toBe('spell');
    expect(resolvePowerDelivery(active('active-utility-x'))).toBe('martial');
    expect(resolvePowerDelivery(active('active-melee-x'))).toBeNull();
    expect(resolvePowerDelivery(active('active-melee-x', { delivery: 'trap' }))).toBe('trap');
  });

  it('only player-learned character Actives are pending', () => {
    const melee = active('active-melee-x');
    expect(powerNeedsDeliveryChoice(melee, pc)).toBe(true);
    expect(powerNeedsDeliveryChoice(melee, npc)).toBe(false);
    expect(powerNeedsDeliveryChoice(active('active-melee-x', { fromArtifact: true }), pc)).toBe(false);
    expect(effectivePowerDelivery(melee, pc)).toBeNull();
    expect(effectivePowerDelivery(melee, npc)).toBe('martial');
  });
});

describe('separate purchase per delivery', () => {
  it('removes owned deliveries and caps at the allowed count', () => {
    const owned = [active('active-melee-x', { delivery: 'martial' }, 'a')];
    const summary = summarizeOwnedDeliveries(owned, 'active-melee-x');
    expect(learnableDeliveries('active-melee-x', summary)).toEqual(['trap']);
    const both = [...owned, active('active-melee-x', { delivery: 'trap' }, 'b')];
    expect(learnableDeliveries('active-melee-x', summarizeOwnedDeliveries(both, 'active-melee-x'))).toEqual([]);
  });

  it('a pending copy cannot pick a sibling delivery', () => {
    const pending = active('active-melee-x', {}, 'b');
    const powers = [active('active-melee-x', { delivery: 'martial' }, 'a'), pending];
    expect(deliveryChoicesForItem(pending, powers)).toEqual(['trap']);
  });
});

describe('new items and updates', () => {
  it('melee Actives without a pick stay pending; spell sets the casting fields', () => {
    expect(initialDeliveryForNewPower('active-melee-x', {})).toBe('');
    expect(initialDeliveryForNewPower('active-ranged-x', {})).toBe('martial');
    expect(initialDeliveryForNewPower('active-ranged-x', { isSpell: true })).toBe('spell');
    expect(initialDeliveryForNewPower('active-ranged-x', { delivery: 'trap' })).toBe('martial');
    expect(deliveryUpdateData('spell', { castingAttribute: 'wits' })).toMatchObject({
      'system.delivery': 'spell',
      'system.isSpell': true,
      'system.castingAttribute': 'wits',
    });
    expect(deliveryUpdateData('trap')).toEqual({ 'system.delivery': 'trap', 'system.isSpell': false });
  });
});
