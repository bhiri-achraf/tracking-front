import { Trolley } from './trolleys.api';

export type TrolleyStatus = 'online' | 'offline' | 'never' | 'inactive';

// A trolley sends its position every few seconds: nothing for 2 minutes means it lost its connection
const ONLINE_MS = 2 * 60 * 1000;

export function trolleyStatus(
  trolley: Pick<Trolley, 'active' | 'lastSeenAt'>,
  now = Date.now(),
): TrolleyStatus {
  if (!trolley.active) return 'inactive';
  if (!trolley.lastSeenAt) return 'never';
  return now - new Date(trolley.lastSeenAt).getTime() < ONLINE_MS ? 'online' : 'offline';
}
