import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { CellDirective } from '../../../shared/table/cell.directive';
import { DataTableComponent } from '../../../shared/table/data-table.component';
import { TableState } from '../../../shared/table/table-state';
import { TableColumn } from '../../../shared/table/table.models';
import { ToastService } from '../../../shared/ui/toasts.component';
import { ZoneDialogComponent } from '../zone-dialog/zone-dialog.component';
import { Zone, ZonesApi } from '../zones.api';

@Component({
  selector: 'app-zone-list',
  imports: [
    PageHeaderComponent,
    IconComponent,
    DataTableComponent,
    CellDirective,
    ZoneDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './zone-list.component.html',
  host: { class: 'flex flex-col gap-6' },
})
export class ZoneListComponent {
  private readonly api = inject(ZonesApi);
  private readonly toasts = inject(ToastService);

  // everyone can read; the backend lets only an admin create and edit
  protected readonly isAdmin = inject(AuthService).isAdmin;

  // null = the window is closed, 'new' = create, a zone = edit it
  protected readonly editing = signal<Zone | 'new' | null>(null);

  protected readonly table = new TableState<Zone>((query) => this.api.findAll(query));

  protected readonly columns = computed<TableColumn[]>(() => [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'center', label: 'Center', class: 'max-md:hidden' },
    { key: 'radiusMeters', label: 'Radius', sortable: true },
    { key: 'active', label: 'Status', sortable: true },
    ...(this.isAdmin() ? [{ key: 'actions', label: 'Actions' }] : []),
  ]);

  protected saved(zone: Zone): void {
    this.toasts.success(`${zone.name} is saved`);
    this.table.reload();
  }
}
