import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { finalize, of, switchMap } from 'rxjs';
import { RestaurantService } from '../../../service/restaurant.service';
import { Restaurant } from '../../../dto/Restaurant';
import { MenuItem } from '../../../dto/MenuItem';
import { environment } from '../../../../environments/enviroment';

@Component({
  selector: 'app-restaurant-management',
  templateUrl: './restaurant-management.component.html',
  styleUrl: './restaurant-management.component.css'
})
export class RestaurantManagementComponent implements OnInit {
  restaurants: Restaurant[] = [];
  menuItems: MenuItem[] = [];
  selectedRestaurant: Restaurant | null = null;
  isLoading = false;
  isSavingRestaurant = false;
  isSavingMenu = false;
  errorMessage = '';
  successMessage = '';
  pageIndex = 0;
  pageSize = 8;
  totalPages = 0;
  totalElements = 0;
  selectedRestaurantImageFile: File | null = null;
  selectedMenuImageFile: File | null = null;
  baseUrl = environment.baseUrl;
  restaurantForm!: FormGroup;
  menuForm!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private restaurantService: RestaurantService
  ) {}

  ngOnInit(): void {
    this.restaurantForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      address: ['', [Validators.required, Validators.minLength(5)]]
    });
    this.menuForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      price: ['', [Validators.required, Validators.min(0)]],
      stock: [0, [Validators.required, Validators.min(0)]]
    });
    this.loadRestaurants();
  }

  loadRestaurants(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.restaurantService.getAllRestaurants(this.pageIndex, this.pageSize).subscribe({
      next: page => {
        this.restaurants = page.content;
        this.totalPages = page.totalPages;
        this.totalElements = page.totalElements;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Impossible de charger les restaurants.';
        this.isLoading = false;
      }
    });
  }

  submitRestaurant(): void {
    if (this.restaurantForm.invalid) {
      this.restaurantForm.markAllAsTouched();
      return;
    }

    this.isSavingRestaurant = true;
    this.errorMessage = '';
    this.successMessage = '';

    const payload = {
      name: this.restaurantForm.value.name!,
      address: this.restaurantForm.value.address!,
      image: ''
    };

    this.restaurantService.createRestaurant(payload).pipe(
      switchMap(created => {
        this.selectedRestaurant = created;
        this.loadMenuItems(created.restaurantId);

        if (!this.selectedRestaurantImageFile) {
          return of(created);
        }
        return this.restaurantService.uploadRestaurantImage(created.restaurantId, this.selectedRestaurantImageFile);
      }),
      finalize(() => {
        this.isSavingRestaurant = false;
      })
    ).subscribe({
      next: created => {
        this.successMessage = 'Restaurant saved successfully.';
        this.selectedRestaurant = created;
        this.restaurantForm.reset();
        this.selectedRestaurantImageFile = null;
        this.loadRestaurants();
      },
      error: () => {
        this.errorMessage = 'Impossible d’enregistrer le restaurant.';
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedRestaurantImageFile = input.files?.[0] ?? null;
  }

  selectRestaurant(restaurant: Restaurant): void {
    this.selectedRestaurant = restaurant;
    this.loadMenuItems(restaurant.restaurantId);
  }

  loadMenuItems(restaurantId: number): void {
    this.restaurantService.getMenuItemsByRestaurantId(restaurantId).subscribe({
      next: items => {
        this.menuItems = items;
      },
      error: () => {
        this.menuItems = [];
      }
    });
  }

  submitMenuItem(): void {
    if (!this.selectedRestaurant) {
      this.errorMessage = 'Sélectionnez ou créez d’abord un restaurant.';
      return;
    }

    if (this.menuForm.invalid) {
      this.menuForm.markAllAsTouched();
      return;
    }

    this.isSavingMenu = true;
    this.errorMessage = '';
    this.successMessage = '';

    const payload = {
      name: this.menuForm.value.name!,
      price: Number(this.menuForm.value.price),
      stock: Number(this.menuForm.value.stock),
      imageUrl: ''
    };

    this.restaurantService.createMenuItem(this.selectedRestaurant.restaurantId, payload).pipe(
      switchMap(created => {
        if (!this.selectedMenuImageFile) {
          return of(created);
        }
        return this.restaurantService.uploadMenuItemImage(created.menuItemId ?? created.itemId!, this.selectedMenuImageFile);
      }),
      finalize(() => {
        this.isSavingMenu = false;
      })
    ).subscribe({
      next: () => {
        this.successMessage = `Plat ajouté pour ${this.selectedRestaurant?.name}.`;
        this.menuForm.reset({ stock: 0 });
        this.selectedMenuImageFile = null;
        this.loadMenuItems(this.selectedRestaurant!.restaurantId);
      },
      error: () => {
        this.errorMessage = 'Impossible d’enregistrer le plat.';
      }
    });
  }

  onMenuFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedMenuImageFile = input.files?.[0] ?? null;
  }

  prevPage(): void {
    if (this.pageIndex > 0) {
      this.pageIndex--;
      this.loadRestaurants();
    }
  }

  nextPage(): void {
    if (this.pageIndex < this.totalPages - 1) {
      this.pageIndex++;
      this.loadRestaurants();
    }
  }

  imageUrl(filename?: string): string | null {
    return filename ? `${this.baseUrl}/restaurants/images/${filename}` : null;
  }

  menuImageUrl(filename?: string): string | null {
    return filename ? `${this.baseUrl}/menu-items/images/${filename}` : null;
  }

}
