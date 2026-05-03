import { Component, OnInit } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { AuthService } from '../../service/auth.service';
import { OrderService } from '../../service/order.service';
import { RestaurantService } from '../../service/restaurant.service';
import { UserService } from '../../service/user.service';
import { MenuItem } from '../../dto/MenuItem';
import { Order } from '../../dto/order/order-response';
import { UserDTO } from '../../dto/auth/UserDTO';

interface UserOrderItemView {
  orderItemId: number;
  menuItemId: number;
  quantity: number;
  subtotal: number;
  name: string;
  imageUrl?: string;
  price: number;
}

interface UserOrderView extends Order {
  items: UserOrderItemView[];
}

@Component({
  selector: 'app-user-orders',
  templateUrl: './user-orders.component.html',
  styleUrl: './user-orders.component.css',
})
export class UserOrdersComponent implements OnInit {
  orders: UserOrderView[] = [];
  isLoading = false;
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private orderService: OrderService,
    private userService: UserService,
    private restaurantService: RestaurantService,
  ) {}

  ngOnInit(): void {
    this.loadUserOrders();
  }

  private loadUserOrders(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.resolveCurrentUser()
      .pipe(
        switchMap((user) => this.orderService.getOrdersByUserId(user.userId)),
        switchMap((orders) => this.enrichOrdersWithMenuItems(orders)),
        catchError(() => {
          this.errorMessage = 'Impossible de charger vos commandes.';
          return of([] as UserOrderView[]);
        }),
      )
      .subscribe((orders) => {
        this.orders = orders;
        this.isLoading = false;
      });
  }

  private resolveCurrentUser() {
    const cachedUser = this.userService.getUserInfo();
    if (cachedUser) {
      return of(cachedUser);
    }

    const username = this.authService.getUsernameFromToken();
    if (!username) {
      throw new Error('No authenticated user found.');
    }

    return this.userService.getUserByUsername(username);
  }

  private enrichOrdersWithMenuItems(orders: Order[]) {
    if (orders.length === 0) {
      return of([] as UserOrderView[]);
    }

    const menuItemIds = Array.from(
      new Set(orders.flatMap((order) => order.items.map((item) => item.menuItemId))),
    );

    if (menuItemIds.length === 0) {
      return of(orders as UserOrderView[]);
    }

    return this.restaurantService.getMenuItemsByIds(menuItemIds).pipe(
      map((menuItems) => this.mapOrdersWithMenuItems(orders, menuItems)),
    );
  }

  private mapOrdersWithMenuItems(orders: Order[], menuItems: MenuItem[]): UserOrderView[] {
    const menuItemById = new Map(menuItems.map((item) => [item.menuItemId, item]));

    return orders.map((order) => ({
      ...order,
      items: order.items.map((item) => {
        const menuItem = menuItemById.get(item.menuItemId);
        return {
          ...item,
          name: menuItem?.name ?? `Article #${item.menuItemId}`,
          imageUrl: menuItem?.imageUrl,
          price: menuItem?.price ?? 0,
        };
      }),
    }));
  }
}
