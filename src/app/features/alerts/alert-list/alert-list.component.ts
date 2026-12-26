import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { filter, merge, skip } from 'rxjs';
import { LiveService } from '../../../core/live/live.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { dateTime, duration } from '../../../shared/format';
import { CellDirective } from '../../../shared/table/cell.directive';
import { DataTableComponent } from '../../../shared/table/data-table.component';
import { TableState } from '../../../shared/table/table-state';
import { TableColumn } from '../../../shared/table/table.models';
import { Alert, AlertsApi } from '../alerts.api';

@Component({
  selector: 'app-alert-list',
  imports: [PageHeaderComponent, DataTableComponent, CellDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './alert-list.component.html',
  host: { class: 'flex flex-col gap-6' },
})
export class AlertListComponent {
  private readonly api = inject(AlertsApi);

  protected readonly dateTime = dateTime;
  protected readonly duration = duration;

  protected readonly table = new TableState<Alert>((query) => this.api.findAll(query));

  protected readonly columns: TableColumn[] = [
    { key: 'trolley', label: 'Trolley' },
    { key: 'leftAt', label: 'Left' },
    { key: 'returnedAt', label: 'Returned', class: 'max-sm:hidden' },
    { key: 'status', label: 'Outside for' },
  ];

  constructor() {
    const live = inject(LiveService);
    // connected again: we may have missed messages (skip: the first value is the state now)
    const reconnected$ = toObservable(live.connected).pipe(skip(1), filter(Boolean));

    // a trolley left or came back: ask for this page again
    merge(live.watch<Alert>('/topic/alerts'), reconnected$)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.table.reload());
  }
}
