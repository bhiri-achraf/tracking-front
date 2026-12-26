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
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../../core/auth/api-error';
import { Trolley, TrolleysApi } from '../trolleys.api';

// One window for both: no trolley = create, a trolley = edit.
@Component({
  selector: 'app-trolley-dialog',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trolley-dialog.component.html',
})
export class TrolleyDialogComponent implements OnInit {
  private readonly api = inject(TrolleysApi);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly trolley = input.required<Trolley | null>();
  readonly saved = output<Trolley>();
  readonly closed = output<void>();

  // the same rules as CreateTrolleyRequest in the backend
  protected readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
    active: [true],
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  // inputs have no value yet in the constructor, so the form is filled here
  ngOnInit(): void {
    const trolley = this.trolley();
    if (trolley) {
      this.form.patchValue(trolley);
    }
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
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

    // a new trolley is always active: the backend decides it
    const { active, ...request } = this.form.getRawValue();
    const trolley = this.trolley();
    const call = trolley
      ? this.api.update(trolley.id, { ...request, active })
      : this.api.create(request);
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
