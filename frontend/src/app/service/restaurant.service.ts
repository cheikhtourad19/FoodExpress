import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Restaurant } from '../dto/Restaurant';
import { Page } from '../dto/Page';
import { MenuItem } from '../dto/MenuItem';
import { environment } from '../../environments/enviroment';

@Injectable({
  providedIn: 'root'
})
export class RestaurantService {
  private restaurantUrl = `${environment.baseUrl}/restaurants`;
  private menuUrl = `${environment.baseUrl}/menu-items`;

  // private restaurantUrl = 'http://localhost:8082/api/v1/restaurants';
  // private menuUrl = 'http://localhost:8082/api/v1/menu-items';

  constructor(private http: HttpClient) { }

  getAllRestaurants(page: number, size: number , keyword? : string): Observable<Page<Restaurant>> {
    let param = new HttpParams().set('page', page.toString()).set('size', size.toString());
    if (keyword) {
      param = param.set('keyword', keyword);
    }
    return this.http.get<Page<Restaurant>>(this.restaurantUrl, { params: param });
  }

  getMenuItemsByRestaurantId(restaurantId: number): Observable<MenuItem[]> {
    return this.http.get<MenuItem[]>(`${this.menuUrl}/restaurant/${restaurantId}`).pipe(
      map(items => items.map(item => this.normalizeMenuItem(item)))
    );
  }

  getMenuItemsByIds(ids: number[]): Observable<MenuItem[]> {
    let params = new HttpParams();
    ids.forEach((id) => {
      params = params.append('ids', id.toString());
    });

    return this.http.get<MenuItem[]>(this.menuUrl, { params }).pipe(
      map(items => items.map(item => this.normalizeMenuItem(item)))
    );
  }

  createRestaurant(restaurant: Omit<Restaurant, 'restaurantId'>): Observable<Restaurant> {
    return this.http.post<Restaurant>(this.restaurantUrl, restaurant);
  }

  uploadRestaurantImage(restaurantId: number, file: File): Observable<Restaurant> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Restaurant>(`${this.restaurantUrl}/${restaurantId}/upload-image`, formData);
  }

  createMenuItem(restaurantId: number, menuItem: Omit<MenuItem, 'menuItemId' | 'itemId' | 'restaurantId'>): Observable<MenuItem> {
    return this.http.post<MenuItem>(`${this.menuUrl}/${restaurantId}`, menuItem).pipe(
      map(item => this.normalizeMenuItem(item))
    );
  }

  uploadMenuItemImage(menuItemId: number, file: File): Observable<MenuItem> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<MenuItem>(`${this.menuUrl}/${menuItemId}/upload-image`, formData).pipe(
      map(item => this.normalizeMenuItem(item))
    );
  }

  private normalizeMenuItem(item: MenuItem): MenuItem {
    return {
      ...item,
      menuItemId: item.menuItemId ?? item.itemId,
      itemId: item.itemId ?? item.menuItemId,
    };
  }
}
