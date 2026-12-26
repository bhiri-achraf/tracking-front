import { distance, duration } from './format';

describe('distance', () => {
  it('uses meters, then kilometers', () => {
    expect(distance(849.6)).toBe('850 m');
    expect(distance(999.6)).toBe('1.0 km');
    expect(distance(2412)).toBe('2.4 km');
  });
});

describe('duration', () => {
  it('uses seconds, then minutes, then hours', () => {
    const from = '2026-12-26T12:00:00Z';
    expect(duration(from, '2026-12-26T12:00:18.006Z')).toBe('18 s');
    expect(duration(from, '2026-12-26T12:05:59Z')).toBe('5 min');
    expect(duration(from, '2026-12-26T14:10:00Z')).toBe('2 h 10 min');
  });
});
