import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { timeAgo } from '../../../shared/format';
import { IconComponent } from '../../../shared/icon/icon.component';
import { CellDirective } from '../../../shared/table/cell.directive';
import { DataTableComponent } from '../../../shared/table/data-table.component';
import { TableState } from '../../../shared/table/table-state';
import { TableColumn } from '../../../shared/table/table.models';
import { ToastService } from '../../../shared/ui/toasts.component';
import { TrolleyStatusComponent } from '../trolley-status.component';
import { TrolleyDialogComponent } from '../trolley-dialog/trolley-dialog.component';
import { TrolleyZonesDialogComponent } from '../trolley-zones-dialog/trolley-zones-dialog.component';
import { Trolley, TrolleysApi } from '../trolleys.api';

@Component({
  selector: 'app-trolley-list',
  imports: [
    PageHeaderComponent,
    IconComponent,
    DataTableComponent,
    CellDirective,
    TrolleyStatusComponent,
    TrolleyDialogComponent,
    TrolleyZonesDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trolley-list.component.html',
  host: { class: 'flex flex-col gap-6' },
})
export class TrolleyListComponent {
  private readonly api = inject(TrolleysApi);
  private readonly toasts = inject(ToastService);

  private readonly auth = inject(AuthService);

  // everyone can read; the backend lets only an admin create and edit,
  // and an admin or an operator choose the zones
  protected readonly isAdmin = this.auth.isAdmin;
  protected readonly timeAgo = timeAgo;

  // null = the window is closed, 'new' = create, a trolley = edit it
  protected readonly editing = signal<Trolley | 'new' | null>(null);

  // the trolley whose zones we choose, null = the window is closed
  protected readonly choosingZones = signal<Trolley | null>(null);

  protected readonly table = new TableState<Trolley>((query) => this.api.findAll(query));

  protected readonly columns = computed<TableColumn[]>(() => [
    { key: 'code', label: 'Code', sortable: true },
    { key: 'name', label: 'Name', sortable: true },
    { key: 'lastSeenAt', label: 'Last seen', class: 'max-sm:hidden' },
    { key: 'active', label: 'Status' },
    ...(!this.auth.readOnly() ? [{ key: 'actions', label: 'Actions' }] : []),
  ]);

  protected saved(trolley: Trolley): void {
    this.toasts.success(`${trolley.name} is saved`);
    this.table.reload();
  }

  protected zonesSaved(trolley: Trolley): void {
    this.toasts.success(`The zones of ${trolley.name} are saved`);
  }
}
