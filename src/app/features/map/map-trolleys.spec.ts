import { Trolley, TrolleyPosition } from '../trolleys/trolleys.api';
import { newestPositions, toMapTrolleys } from './map-trolleys';

describe('toMapTrolleys', () => {
  const now = Date.parse('2026-12-26T12:00:00Z');
  const trolley = (id: number, changes: Partial<Trolley> = {}): Trolley => ({
    id,
    code: `TR-${id}`,
    name: `Trolley ${id}`,
    active: true,
    lastSeenAt: '2026-12-26T11:59:55Z',
    ...changes,
  });
  const position = (trolleyId: number, latitude: number): TrolleyPosition => ({
    id: trolleyId * 10,
    trolleyId,
    latitude,
    longitude: 10.6,
    recordedAt: '2026-12-26T11:59:54Z',
    receivedAt: '2026-12-26T11:59:55Z',
  });

  it('gives each trolley its own position', () => {
    const result = toMapTrolleys(
      [trolley(1), trolley(2)],
      [position(2, 35.2), position(1, 35.1)],
      new Set(),
      now,
    );
    expect(result.map((t) => [t.code, t.latitude, t.online])).toEqual([
      ['TR-1', 35.1, true],
      ['TR-2', 35.2, true],
    ]);
  });

  it('leaves out a trolley without a position, and an inactive one', () => {
    const trolleys = [trolley(1, { lastSeenAt: null }), trolley(2, { active: false })];
    expect(toMapTrolleys(trolleys, [position(2, 35.2)], new Set(), now)).toEqual([]);
  });

  it('marks a trolley that is outside its zones', () => {
    const result = toMapTrolleys(
      [trolley(1), trolley(2)],
      [position(1, 35.1), position(2, 35.2)],
      new Set([2]),
      now,
    );
    expect(result.map((t) => t.outside)).toEqual([false, true]);
  });

  it('keeps a trolley that lost its connection, but not online', () => {
    const lost = trolley(1, { lastSeenAt: '2026-12-26T11:00:00Z' });
    expect(toMapTrolleys([lost], [position(1, 35.1)], new Set(), now)[0].online).toBe(false);
  });
});

describe('newestPositions', () => {
  const position = (trolleyId: number, recordedAt: string, latitude: number): TrolleyPosition => ({
    id: 1,
    trolleyId,
    latitude,
    longitude: 10.6,
    recordedAt,
    receivedAt: recordedAt,
  });
  const known = [
    position(1, '2026-12-26T12:00:05Z', 35.1),
    position(2, '2026-12-26T12:00:05Z', 35.2),
  ];

  it('moves only the trolley of the new position', () => {
    const result = newestPositions(known, [position(1, '2026-12-26T12:00:05.5Z', 35.9)]);
    expect(result.map((p) => p.latitude)).toEqual([35.9, 35.2]);
  });

  it('ignores an older position that arrives late', () => {
    expect(newestPositions(known, [position(1, '2026-12-26T12:00:01Z', 35.9)])).toEqual(known);
  });

  it('adds the first position of a trolley', () => {
    expect(newestPositions([], known)).toEqual(known);
  });
});
