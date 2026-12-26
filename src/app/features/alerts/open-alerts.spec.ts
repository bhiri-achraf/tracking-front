import { Alert } from './alerts.api';
import { applyAlert } from './open-alerts';

describe('applyAlert', () => {
  const alert = (id: number, returnedAt: string | null = null): Alert => ({
    id,
    trolleyId: id,
    trolleyCode: `TR-${id}`,
    trolleyName: `Trolley ${id}`,
    latitude: 35.8,
    longitude: 10.6,
    leftAt: '2026-12-26T12:00:00Z',
    returnedAt,
  });

  it('adds a trolley that left, only once', () => {
    const once = applyAlert([alert(1)], alert(2));
    expect(applyAlert(once, alert(2)).map((a) => a.id)).toEqual([2, 1]);
  });

  it('removes a trolley that came back', () => {
    const back = alert(1, '2026-12-26T12:05:00Z');
    expect(applyAlert([alert(1), alert(2)], back).map((a) => a.id)).toEqual([2]);
  });
});
