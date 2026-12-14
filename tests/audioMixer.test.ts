import { describe, expect, it, vi } from 'vitest';
import { canAllocateVoice, resolveMaterialPairCue } from '../src/engine/audio/manifest';
import { createSoundRouter } from '../src/engine/audio/routing';

describe('Task 18 — Audio mixer, priority, and canonical routing', () => {
  it('resolves material pairs to semantic cues', () => {
    expect(resolveMaterialPairCue('glass', 'ceramic', 14)).toBe('glass');
    expect(resolveMaterialPairCue('glass', 'ceramic', 4)).toBe('tap');
    expect(resolveMaterialPairCue('aluminum', 'ceramic', 8)).toBe('tin');
    expect(resolveMaterialPairCue('steel', 'ceramic', 10)).toBe('metal');
    expect(resolveMaterialPairCue('wood', 'ceramic', 8)).toBe('wood');
    expect(resolveMaterialPairCue('paper', 'ceramic', 4)).toBe('spill');
  });

  it('reserves high/critical voice slots under debris saturation', () => {
    // 16 low-priority slots used (24 - 8 reserved): low-priority denied, critical allowed
    expect(canAllocateVoice(16, 'low')).toBe(false);
    expect(canAllocateVoice(16, 'high')).toBe(true);
    expect(canAllocateVoice(23, 'critical')).toBe(true);
    expect(canAllocateVoice(24, 'critical')).toBe(false);
  });

  it('deduplicates canonical contacts per pair within cooldown', () => {
    const play = vi.fn();
    const router = createSoundRouter(play, () => undefined);
    const point = { x: 0, y: 1, z: 0 };

    router.canonicalContact({
      contactId: '1:1:2',
      entityA: 'can-01',
      entityB: 'corridor:floor',
      materialA: 'aluminum',
      materialB: 'ceramic',
      materialPair: 'aluminum:ceramic',
      point,
      severity: 12,
      cause: 'physical',
      tick: 1,
    });

    // Same pair within cooldown -> suppressed
    router.canonicalContact({
      contactId: '5:1:2',
      entityA: 'corridor:floor',
      entityB: 'can-01',
      materialA: 'ceramic',
      materialB: 'aluminum',
      materialPair: 'aluminum:ceramic',
      point,
      severity: 12,
      cause: 'physical',
      tick: 5,
    });

    expect(play).toHaveBeenCalledTimes(1);
    expect(play).toHaveBeenCalledWith('tin', point, 0.95);
  });

  it('routes vending-housing steel hits to heavyMetal and light aluminum can drops to tin', () => {
    const play = vi.fn();
    const router = createSoundRouter(play, (id) =>
      id === 'vending-01:housing' ? 'vending-housing' : 'chair',
    );
    const point = { x: 1.9, y: 1.0, z: 0 };

    router.canonicalContact({
      contactId: '10:3:4',
      entityA: 'chair-01',
      entityB: 'vending-01:housing',
      materialA: 'wood',
      materialB: 'steel',
      materialPair: 'steel:wood',
      point,
      severity: 12,
      cause: 'physical',
      tick: 10,
    });

    router.canonicalContact({
      contactId: '11:5:6',
      entityA: 'vending-01:item-01',
      entityB: 'corridor:floor',
      materialA: 'aluminum',
      materialB: 'ceramic',
      materialPair: 'aluminum:ceramic',
      point,
      severity: 0.9,
      cause: 'physical',
      tick: 11,
    });

    expect(play).toHaveBeenNthCalledWith(1, 'heavyMetal', point, 0.6);
    expect(play).toHaveBeenNthCalledWith(2, 'tin', point, 0.28);
  });
});
