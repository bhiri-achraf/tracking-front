import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { errorMessage } from '../../../core/auth/api-error';
import { allPages } from '../../../shared/table/all-pages';
import { Zone, ZonesApi } from '../../zones/zones.api';
import { Trolley, TrolleysApi } from '../trolleys.api';

// Choose the zones where a trolley may be.
@Component({
  selector: 'app-trolley-zones-dialog',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trolley-zones-dialog.component.html',
})
export class TrolleyZonesDialogComponent implements OnInit {
  private readonly trolleysApi = inject(TrolleysApi);
  private readonly zonesApi = inject(ZonesApi);

  readonly trolley = input.required<Trolley>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  // null = still loading. Saving replaces the whole list, so it is only possible once
  // the current zones are here: otherwise we would erase them.
  protected readonly zones = signal<Zone[] | null>(null);
  protected readonly selectedIds = signal<ReadonlySet<number>>(new Set());
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  ngOnInit(): void {
    forkJoin({
      zones: allPages((query) => this.zonesApi.findAll(query), 'name,asc'),
      current: this.trolleysApi.findZones(this.trolley().id),
    }).subscribe({
      next: ({ zones, current }) => {
        this.selectedIds.set(new Set(current.map((zone) => zone.id)));
        this.zones.set(zones);
      },
      error: (err) => this.error.set(errorMessage(err)),
    });
  }

  protected toggle(id: number): void {
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }

  protected close(): void {
    this.dialog().nativeElement.close(); // sends the (close) event, like Escape
  }

  protected submit(): void {
    if (this.saving() || !this.zones()) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.trolleysApi.setZones(this.trolley().id, [...this.selectedIds()]).subscribe({
      next: () => {
        this.saved.emit();
        this.close();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }
}
