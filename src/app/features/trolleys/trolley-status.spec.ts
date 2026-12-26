import { trolleyStatus } from './trolley-status';

describe('trolleyStatus', () => {
  const now = Date.parse('2026-12-26T12:00:00Z');

  it('is online when the last position is recent', () => {
    expect(trolleyStatus({ active: true, lastSeenAt: '2026-12-26T11:59:00Z' }, now)).toBe('online');
  });

  it('is offline after 2 minutes without a position', () => {
    expect(trolleyStatus({ active: true, lastSeenAt: '2026-12-26T11:58:00Z' }, now)).toBe(
      'offline',
    );
  });

  it('has never been seen before its first position', () => {
    expect(trolleyStatus({ active: true, lastSeenAt: null }, now)).toBe('never');
  });

  it('is inactive even when a position just arrived', () => {
    expect(trolleyStatus({ active: false, lastSeenAt: '2026-12-26T12:00:00Z' }, now)).toBe(
      'inactive',
    );
  });
});
