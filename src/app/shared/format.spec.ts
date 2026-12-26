import { duration } from './format';

describe('duration', () => {
  it('uses seconds, then minutes, then hours', () => {
    const from = '2026-12-26T12:00:00Z';
    expect(duration(from, '2026-12-26T12:00:18.006Z')).toBe('18 s');
    expect(duration(from, '2026-12-26T12:05:59Z')).toBe('5 min');
    expect(duration(from, '2026-12-26T14:10:00Z')).toBe('2 h 10 min');
  });
});
