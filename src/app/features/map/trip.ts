import { MapFocus, MapPoint } from '../../shared/map/zone-map.component';
import { TrolleyPosition } from '../trolleys/trolleys.api';

// Nothing for 2 minutes: we don't know where the trolley went, so no line there
const GAP_MS = 2 * 60 * 1000;

// Cuts the positions (the oldest first) where the trolley was silent: one line for each part.
export function toLines(positions: TrolleyPosition[]): TrolleyPosition[][] {
  const lines: TrolleyPosition[][] = [];
  let previous: TrolleyPosition | null = null;
  for (const position of positions) {
    if (!previous || Date.parse(position.recordedAt) - Date.parse(previous.recordedAt) > GAP_MS) {
      lines.push([]);
    }
    lines[lines.length - 1].push(position);
    previous = position;
  }
  return lines;
}

// A live position goes at the end. An older one that arrives late is ignored.
export function addToTrip(trip: TrolleyPosition[], position: TrolleyPosition): TrolleyPosition[] {
  const last = trip.at(-1);
  const isNewer = !last || Date.parse(position.recordedAt) > Date.parse(last.recordedAt);
  return isNewer ? [...trip, position] : trip;
}

// The length of all the lines, in meters
export function tripMeters(lines: MapPoint[][]): number {
  let total = 0;
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      total += metersBetween(line[i - 1], line[i]);
    }
  }
  return total;
}

// The place that shows the whole trip
export function around(points: MapPoint[]): MapFocus | null {
  if (!points.length) {
    return null;
  }
  let [south, west, north, east] = [90, 180, -90, -180];
  for (const { latitude, longitude } of points) {
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
    west = Math.min(west, longitude);
    east = Math.max(east, longitude);
  }
  const center = { latitude: (south + north) / 2, longitude: (west + east) / 2 };
  const corner = { latitude: north, longitude: east };
  return { ...center, radiusMeters: Math.max(50, metersBetween(center, corner)) };
}

// The same formula as Zone.contains in the backend (haversine)
function metersBetween(a: MapPoint, b: MapPoint): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}
