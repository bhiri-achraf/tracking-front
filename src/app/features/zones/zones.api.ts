import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Page, PageQuery, toParams } from '../../shared/table/table.models';

// The same shapes as CreateZoneDto, UpdateZoneDto and ZoneResponse in the backend

export interface CreateZoneRequest {
  name: string;
  centerLatitude: number;
  centerLongitude: number;
  radiusMeters: number;
}

export interface UpdateZoneRequest extends CreateZoneRequest {
  active: boolean;
}

export interface Zone extends UpdateZoneRequest {
  id: number;
}

@Injectable({ providedIn: 'root' })
export class ZonesApi {
  private readonly http = inject(HttpClient);

  findAll(query: PageQuery): Observable<Page<Zone>> {
    return this.http.get<Page<Zone>>('/api/zone', { params: toParams(query) });
  }

  create(request: CreateZoneRequest): Observable<Zone> {
    return this.http.post<Zone>('/api/zone', request);
  }

  update(id: number, request: UpdateZoneRequest): Observable<Zone> {
    return this.http.put<Zone>(`/api/zone/${id}`, request);
  }
}
