import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Page, PageQuery, toParams } from '../../shared/table/table.models';

// The same shape as AlertResponse in the backend: a trolley that left its zones
export interface Alert {
  id: number;
  trolleyId: number;
  trolleyCode: string;
  trolleyName: string;
  latitude: number; // where we first saw it outside
  longitude: number;
  leftAt: string;
  returnedAt: string | null; // null = still outside
}

@Injectable({ providedIn: 'root' })
export class AlertsApi {
  private readonly http = inject(HttpClient);

  // the newest first; open: only the trolleys that are outside now
  findAll(query: PageQuery, open = false): Observable<Page<Alert>> {
    return this.http.get<Page<Alert>>('/api/alert', { params: toParams({ ...query, open }) });
  }
}
