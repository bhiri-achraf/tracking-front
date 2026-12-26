import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, filter, map, merge, of, skip, switchMap, tap } from 'rxjs';
import { errorMessage } from '../../core/auth/api-error';
import { LiveService } from '../../core/live/live.service';
import { dateTime, distance } from '../../shared/format';
import { Trolley, TrolleyPosition, TrolleysApi } from '../trolleys/trolleys.api';
import { addToTrip, toLines, tripMeters } from './trip';

const PERIODS = [
  { minutes: 15, label: 'Last 15 minutes' },
  { minutes: 60, label: 'Last hour' },
  { minutes: 6 * 60, label: 'Last 6 hours' },
  { minutes: 24 * 60, label: 'Last 24 hours' }, // the most that the backend accepts
];

// Choose a trolley and a period, and get the way it went. New live positions are added at the end.
//   <app-trip-panel [trolleys]="trolleys()" [(trip)]="trip" (loaded)="..." />
// loaded: a trip that the user asked for has just arrived.
@Component({
  selector: 'app-trip-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trip-panel.component.html',
  host: { class: 'card flex flex-col', role: 'region', 'aria-labelledby': 'trip-title' },
})
export class TripPanelComponent {
  private readonly api = inject(TrolleysApi);
  private readonly live = inject(LiveService);

  readonly trolleys = input.required<Trolley[]>();
  readonly trip = model<TrolleyPosition[]>([]); // the oldest first
  readonly loaded = output<TrolleyPosition[]>();

  protected readonly periods = PERIODS;
  protected readonly dateTime = dateTime;
  protected readonly distance = distance;

  protected readonly trolleyId = signal<number | null>(null); // null = no trip on the map
  protected readonly minutes = signal(15);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly meters = computed(() => tripMeters(toLines(this.trip())));

  private readonly question = computed(() => ({ id: this.trolleyId(), minutes: this.minutes() }));

  constructor() {
    // connected again: we may have missed positions (skip: the first value is the state now)
    const reconnected$ = toObservable(this.live.connected).pipe(skip(1), filter(Boolean));

    merge(
      toObservable(this.question).pipe(map((question) => ({ ...question, asked: true }))),
      reconnected$.pipe(map(() => ({ ...this.question(), asked: false }))),
    )
      .pipe(
        // switchMap: a new choice cancels the one still loading
        switchMap(({ id, minutes, asked }) => {
          this.error.set(null);
          if (asked) {
            this.trip.set([]);
          }
          if (id === null) {
            this.loading.set(false);
            return EMPTY;
          }
          this.loading.set(true);
          const to = new Date();
          const from = new Date(to.getTime() - minutes * 60_000);
          return this.api.findTrip(id, from, to).pipe(
            tap((trip) => {
              // the live positions that arrived while we were waiting
              const newer = this.trip().filter((position) => position.trolleyId === id);
              this.trip.set(newer.reduce(addToTrip, trip));
              this.loading.set(false);
              if (asked) {
                this.loaded.emit(this.trip());
              }
            }),
            catchError((err) => {
              this.error.set(errorMessage(err));
              this.loading.set(false);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe();

    this.live
      .watch<TrolleyPosition>('/topic/positions')
      .pipe(
        filter((position) => position.trolleyId === this.trolleyId()),
        takeUntilDestroyed(),
      )
      .subscribe((position) => this.trip.update((trip) => addToTrip(trip, position)));
  }

  protected chooseTrolley(value: string): void {
    this.trolleyId.set(value ? Number(value) : null);
  }
}
