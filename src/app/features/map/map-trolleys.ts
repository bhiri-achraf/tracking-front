import { MapTrolley } from '../../shared/map/zone-map.component';
import { trolleyStatus } from '../trolleys/trolley-status';
import { Trolley, TrolleyPosition } from '../trolleys/trolleys.api';

// Puts each trolley together with its newest position.
// Not on the map: a trolley that never sent a position, or that is no longer used.
export function toMapTrolleys(
  trolleys: Trolley[],
  positions: TrolleyPosition[],
  outsideIds: ReadonlySet<number> = new Set(),
  now = Date.now(),
): MapTrolley[] {
  const byTrolley = new Map(positions.map((position) => [position.trolleyId, position]));
  return trolleys.flatMap((trolley) => {
    const position = byTrolley.get(trolley.id);
    if (!position || !trolley.active) {
      return [];
    }
    return [
      {
        id: trolley.id,
        code: trolley.code,
        name: trolley.name,
        latitude: position.latitude,
        longitude: position.longitude,
        online: trolleyStatus(trolley, now) === 'online',
        outside: outsideIds.has(trolley.id),
      },
    ];
  });
}

// Adds new positions to the known ones, and keeps the newest of each trolley.
// Positions can arrive in the wrong order: an older one must not move a trolley back.
export function newestPositions(
  known: TrolleyPosition[],
  incoming: TrolleyPosition[],
): TrolleyPosition[] {
  const byTrolley = new Map(known.map((position) => [position.trolleyId, position]));
  for (const position of incoming) {
    const current = byTrolley.get(position.trolleyId);
    if (!current || Date.parse(position.recordedAt) >= Date.parse(current.recordedAt)) {
      byTrolley.set(position.trolleyId, position);
    }
  }
  return [...byTrolley.values()];
}
