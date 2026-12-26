import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { trolleyStatus } from './trolley-status';
import { Trolley } from './trolleys.api';

const BADGES = {
  online: { label: 'Online', css: 'badge-green' },
  offline: { label: 'Offline', css: 'badge-amber' },
  never: { label: 'Never seen', css: 'badge-stone' },
  inactive: { label: 'Inactive', css: 'badge-stone' },
};

@Component({
  selector: 'app-trolley-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="badge().css">{{ badge().label }}</span>`,
})
export class TrolleyStatusComponent {
  readonly trolley = input.required<Trolley>();
  protected readonly badge = computed(() => BADGES[trolleyStatus(this.trolley())]);
}
