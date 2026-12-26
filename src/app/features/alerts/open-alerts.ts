import { Alert } from './alerts.api';

// The open alerts after one live message: a new alert is added, a closed one is removed.
export function applyAlert(open: Alert[], alert: Alert): Alert[] {
  const others = open.filter((known) => known.id !== alert.id);
  return alert.returnedAt ? others : [alert, ...others];
}
