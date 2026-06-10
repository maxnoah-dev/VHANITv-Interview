import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CourierListResponse,
  CourierApiResponse,
  CourierStatistics,
} from './courier.interface';

export interface CourierQueryParams {
  status?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export interface ApproveRejectResponse {
  message: string;
  status: string;
  reason?: string;
}

@Injectable({ providedIn: 'root' })
export class CourierService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/couriers';

  findAll(params: CourierQueryParams): Observable<CourierListResponse> {
    let httpParams = new HttpParams();
    if (params.status) httpParams = httpParams.set('status', params.status);
    if (params.search) httpParams = httpParams.set('search', params.search);
    if (params.fromDate) httpParams = httpParams.set('fromDate', params.fromDate);
    if (params.toDate) httpParams = httpParams.set('toDate', params.toDate);
    if (params.page !== undefined) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit.toString());

    return this.http.get<CourierListResponse>(this.baseUrl, { params: httpParams });
  }

  approve(externalId: string): Observable<ApproveRejectResponse> {
    return this.http.post<ApproveRejectResponse>(`${this.baseUrl}/${externalId}/approve`, {});
  }

  reject(externalId: string, reason: string): Observable<ApproveRejectResponse> {
    return this.http.post<ApproveRejectResponse>(`${this.baseUrl}/${externalId}/reject`, { reason });
  }

  requestOtp(phone: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/otp/request`, { phone });
  }
}
