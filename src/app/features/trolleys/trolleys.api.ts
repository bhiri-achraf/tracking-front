import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Page, PageQuery, toParams } from '../../shared/table/table.models';

// The same shapes as CreateTrolleyRequest, UpdateTrolleyRequest and TrolleyResponse in the backend

export interface CreateTrolleyRequest {
  code: string;
  name: string;
}

export interface UpdateTrolleyRequest extends CreateTrolleyRequest {
  active: boolean;
}

export interface Trolley extends UpdateTrolleyRequest {
  id: number;
  lastSeenAt: string | null; // null until its first position arrives
}

// The newest position of one trolley (TrolleyPositionResponse)
export interface TrolleyPosition {
  id: number;
  trolleyId: number;
  latitude: number;
  longitude: number;
  recordedAt: string; // when the trolley was there
  receivedAt: string; // when the backend got the message
}

@Injectable({ providedIn: 'root' })
export class TrolleysApi {
  private readonly http = inject(HttpClient);

  findAll(query: PageQuery): Observable<Page<Trolley>> {
    return this.http.get<Page<Trolley>>('/api/trolley', { params: toParams(query) });
  }

  // one position per trolley; a trolley that never sent one is not in the list
  findLatestPositions(): Observable<TrolleyPosition[]> {
    return this.http.get<TrolleyPosition[]>('/api/trolley/positions');
  }

  create(request: CreateTrolleyRequest): Observable<Trolley> {
    return this.http.post<Trolley>('/api/trolley', request);
  }

  update(id: number, request: UpdateTrolleyRequest): Observable<Trolley> {
    return this.http.put<Trolley>(`/api/trolley/${id}`, request);
  }
}
