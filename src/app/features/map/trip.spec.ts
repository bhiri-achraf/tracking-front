import { TrolleyPosition } from '../trolleys/trolleys.api';
import { addToTrip, around, toLines, tripMeters } from './trip';

const at = (seconds: number, latitude = 35): TrolleyPosition => {
  const time = new Date(Date.parse('2026-12-26T12:00:00Z') + seconds * 1000).toISOString();
  return { id: seconds, trolleyId: 1, latitude, longitude: 10, recordedAt: time, receivedAt: time };
};

describe('trip', () => {
  it('cuts the line where the trolley was silent for more than 2 minutes', () => {
    const lines = toLines([at(0), at(3), at(123), at(244)]);
    expect(lines.map((line) => line.map((p) => p.id))).toEqual([[0, 3, 123], [244]]);
    expect(toLines([])).toEqual([]);
  });

  it('adds a live position at the end, and ignores one that is late or already there', () => {
    const trip = addToTrip([at(0)], at(3));
    expect(trip.map((p) => p.id)).toEqual([0, 3]);
    expect(addToTrip(trip, at(3))).toBe(trip);
    expect(addToTrip(trip, at(1))).toBe(trip);
  });

  it('measures the lines, not the silent part between them', () => {
    // 0.001 degrees of latitude is about 111 m
    const lines = [
      [at(0, 35), at(3, 35.001)],
      [at(300, 35.01), at(303, 35.011)],
    ];
    expect(Math.round(tripMeters(lines))).toBe(222);
  });

  it('finds the place that shows the whole trip', () => {
    const focus = around([at(0, 35), at(3, 35.002)]);
    expect(focus?.latitude).toBeCloseTo(35.001);
    expect(Math.round(focus?.radiusMeters ?? 0)).toBe(111);
    expect(around([])).toBeNull();
  });
});
