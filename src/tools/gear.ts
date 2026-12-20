import { z } from 'zod';
import { LegacyLoginRequiredError } from '../garmin/legacy-auth';
import { defineTool } from './define';
import { compact, km, round } from './format';

type Raw = Record<string, any>;

function resolveGearName(raw: Raw): string | undefined {
  if (raw.displayName) return raw.displayName;
  if (raw.gearName) return raw.gearName;
  if (raw.customMakeModel) return raw.customMakeModel;
  const parts = [raw.gearMakeName, raw.gearModelName].filter(Boolean);
  return parts.length ? parts.join(' ') : undefined;
}

export function summarizeGearItem(raw: Raw, stats?: Raw | null) {
  const distanceMeters = stats?.totalDistance ?? raw.totalDistance;
  const maxMeters = raw.maximumMeters > 0 ? raw.maximumMeters : undefined;
  const distanceKm = km(distanceMeters, 1);
  const maxDistanceKm = km(maxMeters, 0);
  const remainingKm = maxMeters && distanceMeters !== undefined ? round((maxMeters - distanceMeters) / 1000, 1) : undefined;
  const lifeUsedPct = maxMeters && distanceMeters !== undefined ? round((distanceMeters / maxMeters) * 100) : undefined;

  return compact({
    uuid: raw.uuid,
    name: resolveGearName(raw),
    make: raw.gearMakeName,
    model: raw.gearModelName ?? raw.customMakeModel,
    type: raw.gearTypeName?.toLowerCase(),
    status: raw.gearStatusName?.toLowerCase(),
    dateAdded: raw.dateBegin ? String(raw.dateBegin).slice(0, 10) : undefined,
    dateRetired: raw.dateEnd ? String(raw.dateEnd).slice(0, 10) : undefined,
    distanceKm,
    maxDistanceKm,
    remainingKm,
    lifeUsedPct,
    activities: stats?.totalActivities ?? raw.totalActivities,
  });
}

export function summarizeActivityGear(raw: unknown) {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  return raw.map((item) =>
    compact({
      uuid: item?.uuid,
      name: resolveGearName(item ?? {}),
      make: item?.gearMakeName,
      model: item?.gearModelName ?? item?.customMakeModel,
      type: item?.gearTypeName?.toLowerCase(),
      status: item?.gearStatusName?.toLowerCase(),
    }),
  );
}

export const gear = defineTool({
  name: 'gear',
  title: 'Gear',
  description:
    'Running shoes and other tracked gear in Garmin Connect: name, make/model, status (active or retired), total distance in km, max lifespan km, remaining km, percent life used and activity count. Needs the optional email login.',
  input: {
    includeRetired: z.boolean().optional().describe('Include retired gear. Default false (active gear only).'),
  },
  run: async ({ includeRetired }, { client }) => {
    if (!client.hasLegacyLogin) throw new LegacyLoginRequiredError();
    const list = ((await client.getGear(includeRetired ?? false)) as Raw[] | undefined) ?? [];
    const items = await Promise.all(
      list.map(async (item) => {
        const stats = item.uuid ? await client.getGearStats(item.uuid).catch(() => null) : null;
        return summarizeGearItem(item, stats as Raw | null);
      }),
    );
    return { count: items.length, gear: items };
  },
});
