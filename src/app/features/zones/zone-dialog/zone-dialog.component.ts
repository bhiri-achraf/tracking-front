import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../../core/auth/api-error';
import { MapPoint, MapZone, ZoneMapComponent } from '../../../shared/map/zone-map.component';
import { Zone, ZonesApi } from '../zones.api';

// One window for both: no zone = create, a zone = edit.
@Component({
  selector: 'app-zone-dialog',
  imports: [ReactiveFormsModule, ZoneMapComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './zone-dialog.component.html',
})
export class ZoneDialogComponent implements OnInit {
  private readonly api = inject(ZonesApi);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly zone = input.required<Zone | null>();
  readonly saved = output<Zone>();
  readonly closed = output<void>();

  // the same rules as CreateZoneDto in the backend. null = the number field is empty
  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
    centerLatitude: [
      null as number | null,
      [Validators.required, Validators.min(-90), Validators.max(90)],
    ],
    centerLongitude: [
      null as number | null,
      [Validators.required, Validators.min(-180), Validators.max(180)],
    ],
    radiusMeters: [
      100 as number | null,
      [
        Validators.required,
        Validators.min(1),
        Validators.max(100_000),
        Validators.pattern(/^\d+$/),
      ],
    ],
    active: [true],
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  private readonly value = toSignal(this.form.valueChanges);

  // the circle on the small map follows the form; nothing until the numbers are right
  protected readonly preview = computed<MapZone[]>(() => {
    this.value();
    const { centerLatitude, centerLongitude, radiusMeters } = this.form.controls;
    if (centerLatitude.invalid || centerLongitude.invalid || radiusMeters.invalid) {
      return [];
    }
    return [
      {
        id: 0,
        name: this.form.controls.name.value || 'New zone',
        centerLatitude: centerLatitude.value!,
        centerLongitude: centerLongitude.value!,
        radiusMeters: radiusMeters.value!,
        active: this.form.controls.active.value,
      },
    ];
  });

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  // inputs have no value yet in the constructor, so the form is filled here
  ngOnInit(): void {
    const zone = this.zone();
    if (zone) {
      this.form.patchValue(zone);
    }
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  // a click on the map is the new center
  protected pick(point: MapPoint): void {
    this.form.patchValue({ centerLatitude: point.latitude, centerLongitude: point.longitude });
  }

  protected close(): void {
    this.dialog().nativeElement.close(); // sends the (close) event, like Escape
  }

  protected submit(): void {
    if (this.saving()) {
      return; // a double-click must not save it twice
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    const { name, centerLatitude, centerLongitude, radiusMeters, active } = this.form.getRawValue();
    const request = {
      name,
      centerLatitude: centerLatitude!, // the form is valid: no null here
      centerLongitude: centerLongitude!,
      radiusMeters: radiusMeters!,
    };
    const zone = this.zone();
    // a new zone is always active: the backend decides it
    const call = zone ? this.api.update(zone.id, { ...request, active }) : this.api.create(request);
    call.subscribe({
      next: (result) => {
        this.saved.emit(result);
        this.close();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }
}
