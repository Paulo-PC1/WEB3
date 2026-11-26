import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { DatePipe } from '@angular/common';

import { firstValueFrom } from 'rxjs';
import moment from 'moment';

import { AuthService } from '../security/auth.service';
import { Activity, ActivityStatistics } from '../core/model';
import { environment } from '../../environments/environment';


export class ActivityFilter {
  user?: any;
  type?: string;
  initialDate?: Date;
  finalDate?: Date;
  page = 0;
  itemsPerPage = 5;
  sortField = 'date';
  sortOrder = -1; // 1 = crescente, -1 = decrescente
}

@Injectable({
  providedIn: 'root'
})
export class ActivityService {

  activitiesUrl = `${environment.apiUrl}/activities`;

  email: any;

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private datePipe: DatePipe
  ) { }

  async listByUser(): Promise<any> {
    this.email = this.auth.jwtPayload?.sub;
    return await firstValueFrom(this.http.get(`${this.activitiesUrl}/user/${this.email}`));
  }

  async filter(filter: ActivityFilter): Promise<any> {
    const direction = filter.sortOrder === 1 ? 'asc' : 'desc';

    let params = new HttpParams()
      .set('page', filter.page)
      .set('size', filter.itemsPerPage)
      .set('sort', `${filter.sortField},${direction}`);


    if (filter.user) {
      params = params.set('user', filter.user);
    }

    if (filter.type) {
      params = params.set('type', filter.type);
    }

    if (filter.initialDate) {
      params = params.set('initialDate', this.datePipe.transform(filter.initialDate, 'yyyy-MM-dd')!);
    }

    if (filter.finalDate) {
      params = params.set('finalDate', this.datePipe.transform(filter.finalDate, 'yyyy-MM-dd')!);
    }

    const response: any = await firstValueFrom(
      this.http.get(this.activitiesUrl, { params })
    );

    // A API devolve uma página: os registros ficam em "content"
    // e o total de registros (de todas as páginas) em "totalElements"
    return {
      activities: response.content,
      total: response.totalElements
    };
  }

  async add(activity: Activity): Promise<Activity> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const body = Activity.toJson(activity);
    return await firstValueFrom(this.http.post<Activity>(this.activitiesUrl, body, { headers }));
  }

  async delete(id: number): Promise<any> {
    await this.http.delete(`${this.activitiesUrl}/${id}`)
      .toPromise();
    return null;
  }

  async update(activity: Activity): Promise<Activity | undefined> {
    const headers = new HttpHeaders()
      .append('Content-Type', 'application/json');

    const response = await this.http.put<Activity>(`${this.activitiesUrl}/${activity.id}`, Activity.toJson(activity), { headers })
      .toPromise();
    const updated = response;
    if (updated) {
      this.stringToDate(updated);
    }
    return updated;
  }

  async findById(id: number): Promise<Activity | undefined> {
    const response = await this.http.get<Activity>(`${this.activitiesUrl}/${id}`)
      .toPromise();
    const activity = response;
    if (activity) {
      this.stringToDate(activity);
    }
    return activity;
  }

  private stringToDate(activity: Activity): void {
    activity.date = moment(activity.date, 'DD/MM/YYYY').toDate();
  }

  async statistics(): Promise<ActivityStatistics> {
    return await firstValueFrom(
      this.http.get<ActivityStatistics>(`${this.activitiesUrl}/statistics`)
    );
  }
}