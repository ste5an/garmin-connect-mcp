import { describe, expect, it } from 'vitest';
import { summarizeActivityGear, summarizeGearItem } from './gear';

describe('summarizeGearItem', () => {
  it('combines gear metadata and distance stats in km', () => {
    const item = summarizeGearItem(
      {
        uuid: 'shoe-1',
        displayName: 'Asics Superblast',
        gearMakeName: 'Asics',
        gearModelName: 'Superblast',
        gearTypeName: 'Shoes',
        gearStatusName: 'active',
        dateBegin: '2026-12-15T00:00:00.0',
        maximumMeters: 600_000,
      },
      {
        totalDistance: 154_250,
        totalActivities: 18,
      },
    );
    expect(item).toEqual({
      uuid: 'shoe-1',
      name: 'Asics Superblast',
      make: 'Asics',
      model: 'Superblast',
      type: 'shoes',
      status: 'active',
      dateAdded: '2026-12-15',
      distanceKm: 154.3,
      maxDistanceKm: 600,
      remainingKm: 445.8,
      lifeUsedPct: 26,
      activities: 18,
    });
  });

  it('falls back to customMakeModel and omits max life fields when unset', () => {
    const item = summarizeGearItem({
      uuid: 'shoe-2',
      customMakeModel: 'Adidas Adios Pro 4',
      gearStatusName: 'retired',
      dateBegin: '2026-01-01',
      dateEnd: '2026-12-12',
      maximumMeters: 0,
      totalDistance: 320_000,
    });
    expect(item).toEqual({
      uuid: 'shoe-2',
      name: 'Adidas Adios Pro 4',
      model: 'Adidas Adios Pro 4',
      status: 'retired',
      dateAdded: '2026-01-01',
      dateRetired: '2026-12-12',
      distanceKm: 320,
    });
  });
});

describe('summarizeActivityGear', () => {
  it('returns undefined when no gear is linked', () => {
    expect(summarizeActivityGear([])).toBeUndefined();
    expect(summarizeActivityGear(undefined)).toBeUndefined();
  });

  it('maps linked gear concisely', () => {
    expect(
      summarizeActivityGear([
        {
          uuid: 'shoe-1',
          gearMakeName: 'Adidas',
          gearModelName: 'Adizero Evo SL',
          gearTypeName: 'Shoes',
          gearStatusName: 'active',
        },
      ]),
    ).toEqual([
      {
        uuid: 'shoe-1',
        name: 'Adidas Adizero Evo SL',
        make: 'Adidas',
        model: 'Adizero Evo SL',
        type: 'shoes',
        status: 'active',
      },
    ]);
  });
});
