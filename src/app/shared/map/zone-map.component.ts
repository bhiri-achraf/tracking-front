import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';

// A circle on the map: the same fields as a zone
export interface MapZone {
  id: number;
  name: string;
  centerLatitude: number;
  centerLongitude: number;
  radiusMeters: number;
  active: boolean;
}

export interface MapPoint {
  latitude: number;
  longitude: number;
}

// A trolley on the map
export interface MapTrolley extends MapPoint {
  id: number;
  code: string;
  name: string;
  online: boolean;
  outside: boolean; // outside its zones
}

// A place to show, and how far around it
export interface MapFocus extends MapPoint {
  radiusMeters: number;
}

// Where the map opens when there is nothing to show yet
const DEFAULT_CENTER: L.LatLngTuple = [35.8256, 10.6084];

// The map (Leaflet + OpenStreetMap): zones are circles, trolleys are dots with their code.
//   <app-zone-map [zones]="zones()" [trolleys]="trolleys()" [focus]="place()" (picked)="..." />
// lines: the way a trolley went, one or more lines.
// focus: the map moves there each time it gets a new object.
// picked: the user clicked on the map, at this point.
@Component({
  selector: 'app-zone-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // isolate: Leaflet uses high z-index values, they must stay inside the map
  host: { class: 'isolate block overflow-hidden' },
  template: `<div #host class="size-full" role="application" aria-label="Map"></div>`,
})
export class ZoneMapComponent {
  readonly zones = input.required<MapZone[]>();
  readonly trolleys = input<MapTrolley[]>([]);
  readonly lines = input<MapPoint[][]>([]);
  readonly focus = input<MapFocus | null>(null);
  readonly picked = output<MapPoint>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly map = signal<L.Map | null>(null);
  private readonly circles = L.layerGroup();
  private readonly paths = L.layerGroup();
  // the marker of each trolley (by id), kept so that it moves instead of being drawn again
  private readonly markers = new Map<number, L.Marker>();
  private fitted = false;

  constructor() {
    afterNextRender(() => this.createMap());
    effect(() => this.drawZones());
    effect(() => this.drawLines());
    effect(() => this.drawTrolleys());
    effect(() => this.fitOnce());
    effect(() => this.showFocus());

    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.map()?.remove());
  }

  private createMap(): void {
    const map = L.map(this.host().nativeElement).setView(DEFAULT_CENTER, 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    this.circles.addTo(map);
    this.paths.addTo(map);

    map.on('click', (event) => {
      const point = event.latlng.wrap();
      this.picked.emit({ latitude: round(point.lat), longitude: round(point.lng) });
    });

    // Leaflet measures its box only once: tell it when the box changes (sidebar, dialog, phone rotation)
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(this.host().nativeElement);
    map.on('unload', () => observer.disconnect());

    this.map.set(map);
  }

  private drawZones(): void {
    const map = this.map();
    const zones = this.zones();
    if (!map) {
      return;
    }
    this.circles.clearLayers();
    for (const zone of zones) {
      // an element and not a string: Leaflet reads strings as HTML, and a name is typed by a user
      const label = document.createElement('span');
      label.textContent = zone.name;
      L.circle([zone.centerLatitude, zone.centerLongitude], {
        radius: zone.radiusMeters,
        weight: 2,
        className: zone.active
          ? 'fill-brand-500 stroke-brand-700'
          : 'fill-stone-400 stroke-stone-500',
      })
        .bindTooltip(label)
        .addTo(this.circles);
    }
  }

  private drawLines(): void {
    const map = this.map();
    const lines = this.lines();
    if (!map) {
      return;
    }
    this.paths.clearLayers();
    for (const line of lines) {
      L.polyline(
        line.map((point): L.LatLngTuple => [point.latitude, point.longitude]),
        { weight: 4, interactive: false, className: 'stroke-violet-700' },
      ).addTo(this.paths);
    }
    const start = lines[0]?.[0];
    if (start) {
      L.circleMarker([start.latitude, start.longitude], {
        radius: 6,
        weight: 3,
        fillOpacity: 1,
        interactive: false,
        className: 'fill-white stroke-violet-700',
      }).addTo(this.paths);
    }
  }

  private drawTrolleys(): void {
    const map = this.map();
    const trolleys = this.trolleys();
    if (!map) {
      return;
    }
    const ids = new Set(trolleys.map((trolley) => trolley.id));
    for (const [id, marker] of this.markers) {
      if (!ids.has(id)) {
        marker.remove();
        this.markers.delete(id);
      }
    }
    for (const trolley of trolleys) {
      const point: L.LatLngTuple = [trolley.latitude, trolley.longitude];
      const marker = this.markers.get(trolley.id);
      if (marker) {
        marker.setLatLng(point).setIcon(trolleyIcon(trolley));
      } else {
        this.markers.set(
          trolley.id,
          L.marker(point, {
            icon: trolleyIcon(trolley),
            interactive: false,
            keyboard: false,
          }).addTo(map),
        );
      }
    }
  }

  // shows everything when the data arrives, one time: later the user moves the map as they like
  private fitOnce(): void {
    const map = this.map();
    const boxes = [
      ...this.zones().map((zone) =>
        box(zone.centerLatitude, zone.centerLongitude, zone.radiusMeters),
      ),
      ...this.trolleys().map((trolley) => box(trolley.latitude, trolley.longitude, 50)),
    ];
    if (map && boxes.length && !this.fitted) {
      this.fitted = true;
      const all = L.latLngBounds(boxes.flatMap((b) => [b.getSouthWest(), b.getNorthEast()]));
      map.fitBounds(all, { padding: [24, 24], maxZoom: 16 });
    }
  }

  private showFocus(): void {
    const map = this.map();
    const focus = this.focus();
    if (map && focus) {
      map.fitBounds(box(focus.latitude, focus.longitude, focus.radiusMeters), {
        padding: [48, 48],
        maxZoom: 17,
      });
    }
  }
}

function box(latitude: number, longitude: number, radiusMeters: number): L.LatLngBounds {
  return L.latLng(latitude, longitude).toBounds(radiusMeters * 2);
}

// a dot with the code next to it, built as elements: a code is typed by a user, never as HTML
function trolleyIcon(trolley: MapTrolley): L.DivIcon {
  const root = document.createElement('div');
  root.className = 'flex -translate-y-1/2 -translate-x-2 flex-row items-center gap-1';
  root.title = trolley.name;
  const dot = document.createElement('span');
  dot.className = `size-4 shrink-0 rounded-full border-2 border-white shadow ${
    trolley.outside ? 'bg-red-600' : trolley.online ? 'bg-emerald-600' : 'bg-amber-500'
  }`;
  const code = document.createElement('span');
  code.className =
    'rounded bg-white/90 px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap text-stone-900 shadow';
  code.textContent = trolley.code;
  root.append(dot, code);
  return L.divIcon({ html: root, className: '', iconSize: [0, 0] });
}

// 6 decimals is about 10 cm
function round(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
