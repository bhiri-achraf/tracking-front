import { Injectable, computed, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, catchError, exhaustMap, filter, merge, tap, timer } from 'rxjs';
import { LiveService } from '../../core/live/live.service';
import { allPages } from '../../shared/table/all-pages';
import { ToastService } from '../../shared/ui/toasts.component';
import { Alert, AlertsApi } from './alerts.api';
import { applyAlert } from './open-alerts';

const REFRESH_MS = 30_000;

// The trolleys that are outside their zones now, for the whole app: menu, map and alerts page.
@Injectable({ providedIn: 'root' })
export class OpenAlertsService {
  private readonly api = inject(AlertsApi);
  private readonly live = inject(LiveService);
  private readonly toasts = inject(ToastService);

  private readonly open = signal<Alert[]>([]);

  readonly count = computed(() => this.open().length);
  readonly trolleyIds = computed<ReadonlySet<number>>(
    () => new Set(this.open().map((alert) => alert.trolleyId)),
  );

  // a new connection: we may have missed messages while it was lost
  private readonly reconnected$ = toObservable(this.live.connected).pipe(filter(Boolean));

  // The layout listens as long as someone is logged in.
  watch(): Observable<unknown> {
    this.open.set([]); // nothing left from the last user
    const all$ = merge(timer(0, REFRESH_MS), this.reconnected$).pipe(
      exhaustMap(() =>
        allPages((query) => this.api.findAll(query, true), '').pipe(
          catchError(() => EMPTY), // try again at the next tick
        ),
      ),
      tap((alerts) => this.open.set(alerts)),
    );
    const live$ = this.live.watch<Alert>('/topic/alerts').pipe(tap((alert) => this.show(alert)));
    return merge(all$, live$);
  }

  private show(alert: Alert): void {
    this.open.update((open) => applyAlert(open, alert));
    if (alert.returnedAt) {
      this.toasts.success(`${alert.trolleyCode} is back in its zones`);
    } else {
      this.toasts.error(`${alert.trolleyCode} left its zones`);
    }
  }
}
