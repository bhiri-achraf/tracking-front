import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError, exhaustMap, filter, forkJoin, timer } from 'rxjs';
import { errorMessage } from '../../core/auth/api-error';
import { LiveService } from '../../core/live/live.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { timeAgo } from '../../shared/format';
import { IconComponent } from '../../shared/icon/icon.component';
import { MapFocus, ZoneMapComponent } from '../../shared/map/zone-map.component';
import { allPages } from '../../shared/table/all-pages';
import { OpenAlertsService } from '../alerts/open-alerts.service';
import { TrolleyStatusComponent } from '../trolleys/trolley-status.component';
import { Trolley, TrolleyPosition, TrolleysApi } from '../trolleys/trolleys.api';
import { Zone, ZonesApi } from '../zones/zones.api';
import { newestPositions, toMapTrolleys } from './map-trolleys';
import { TripPanelComponent } from './trip-panel.component';
import { around, toLines } from './trip';

const REFRESH_MS = 5_000;
// with the live connection, we still ask for everything again, but only once every 6 times (30 seconds)
const LIVE_REFRESH_TICKS = 6;

// The zones and the trolleys on the map.
// The backend sends each new position live. If that connection is lost, the page asks every 5 seconds.
@Component({
  selector: 'app-map-page',
  imports: [
    PageHeaderComponent,
    IconComponent,
    ZoneMapComponent,
    TrolleyStatusComponent,
    TripPanelComponent,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './map-page.component.html',
  host: { class: 'flex flex-1 flex-col gap-6' },
})
export class MapPageComponent {
  private readonly zonesApi = inject(ZonesApi);
  private readonly trolleysApi = inject(TrolleysApi);
  private readonly liveService = inject(LiveService);

  protected readonly live = this.liveService.connected;
  // the trolleys that are outside their zones now
  protected readonly outsideIds = inject(OpenAlertsService).trolleyIds;

  protected readonly zones = signal<Zone[] | null>(null); // null = still loading
  protected readonly trolleys = signal<Trolley[] | null>(null);
  protected readonly error = signal<string | null>(null);
  private readonly positions = signal<TrolleyPosition[]>([]);
  // where the user asked the map to go
  protected readonly focus = signal<MapFocus | null>(null);

  // the way one trolley went, chosen in the trip panel
  protected readonly trip = signal<TrolleyPosition[]>([]);
  protected readonly tripLines = computed(() => toLines(this.trip()));

  protected readonly mapTrolleys = computed(() =>
    toMapTrolleys(this.trolleys() ?? [], this.positions(), this.outsideIds()),
  );
  // false until both lists are here, so the first view of the map shows everything
  protected readonly ready = computed(() => this.zones() !== null && this.trolleys() !== null);
  private readonly pointById = computed(
    () => new Map(this.mapTrolleys().map((trolley) => [trolley.id, trolley])),
  );
  protected readonly timeAgo = timeAgo;

  constructor() {
    allPages((query) => this.zonesApi.findAll(query), 'name,asc')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (zones) => this.zones.set(zones),
        error: (err) => this.error.set(errorMessage(err)),
      });

    this.liveService
      .watch<TrolleyPosition>('/topic/positions')
      .pipe(takeUntilDestroyed())
      .subscribe((position) => this.showPosition(position));

    // exhaustMap: if one answer is slow, don't start a second question
    timer(0, REFRESH_MS)
      .pipe(
        filter((tick) => !this.live() || tick % LIVE_REFRESH_TICKS === 0),
        exhaustMap(() =>
          forkJoin({
            trolleys: allPages((query) => this.trolleysApi.findAll(query), 'code,asc'),
            positions: this.trolleysApi.findLatestPositions(),
          }).pipe(
            catchError((err) => {
              this.error.set(errorMessage(err));
              return EMPTY; // try again at the next tick
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ trolleys, positions }) => {
        this.positions.update((known) => newestPositions(known, positions));
        this.trolleys.set(trolleys);
        if (this.zones()) {
          this.error.set(null);
        }
      });
  }

  // one new position, just sent by the backend
  private showPosition(position: TrolleyPosition): void {
    this.positions.update((known) => newestPositions(known, [position]));
    this.trolleys.update(
      (trolleys) =>
        trolleys?.map((trolley) =>
          trolley.id === position.trolleyId
            ? { ...trolley, lastSeenAt: position.receivedAt }
            : trolley,
        ) ?? null,
    );
  }

  protected isOnMap(trolley: Trolley): boolean {
    return this.pointById().has(trolley.id);
  }

  protected showTrolley(trolley: Trolley): void {
    const point = this.pointById().get(trolley.id);
    if (point) {
      this.focus.set({ latitude: point.latitude, longitude: point.longitude, radiusMeters: 150 });
    }
  }

  protected showTrip(trip: TrolleyPosition[]): void {
    const place = around(trip);
    if (place) {
      this.focus.set(place);
    }
  }

  protected showZone(zone: Zone): void {
    this.focus.set({
      latitude: zone.centerLatitude,
      longitude: zone.centerLongitude,
      radiusMeters: zone.radiusMeters,
    });
  }
}
