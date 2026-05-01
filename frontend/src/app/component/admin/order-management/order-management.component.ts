import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Order, OrderStatus } from '../../../dto/order/order-response';
import { OrderService } from '../../../service/order.service';

@Component({
  selector: 'app-order-management',
  templateUrl: './order-management.component.html',
  styleUrl: './order-management.component.css',
})
export class OrderManagementComponent implements OnInit {
  orders: Order[] = [];
  selectedOrder: Order | null = null;
  isLoading = false;
  isDetailLoading = false;
  isSaving = false;
  errorMessage = '';
  detailErrorMessage = '';
  successMessage = '';
  pageIndex = 0;
  pageSize = 10;
  totalPages = 0;
  totalElements = 0;
  orderStatusOptions = Object.values(OrderStatus);
  statusForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private orderService: OrderService,
  ) {
    this.statusForm = this.fb.group({
      status: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.orderService
      .getOrders(this.pageIndex, this.pageSize)
      .pipe(
        finalize(() => {
          this.isLoading = false;
        }),
      )
      .subscribe({
        next: (page) => {
          this.orders = page.content;
          this.totalPages = page.totalPages;
          this.totalElements = page.totalElements;
        },
        error: () => {
          this.errorMessage = 'Impossible de charger les commandes.';
        },
      });
  }

  prevPage(): void {
    if (this.pageIndex > 0) {
      this.pageIndex--;
      this.loadOrders();
    }
  }

  nextPage(): void {
    if (this.pageIndex < this.totalPages - 1) {
      this.pageIndex++;
      this.loadOrders();
    }
  }

  selectOrder(order: Order): void {
    this.selectedOrder = null;
    this.detailErrorMessage = '';
    this.successMessage = '';
    this.isDetailLoading = true;

    this.orderService
      .getOrder(order.orderId)
      .pipe(
        finalize(() => {
          this.isDetailLoading = false;
        }),
      )
      .subscribe({
        next: (selectedOrder) => {
          this.selectedOrder = selectedOrder;
          this.statusForm.reset({ status: selectedOrder.status });
        },
        error: () => {
          this.detailErrorMessage =
            'Impossible de charger le détail de la commande.';
        },
      });
  }

  updateStatus(): void {
    if (!this.selectedOrder || this.statusForm.invalid) {
      this.statusForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.detailErrorMessage = '';
    this.successMessage = '';

    this.orderService
      .updateOrderStatus(this.selectedOrder.orderId, {
        status: this.statusForm.value.status,
      })
      .pipe(
        finalize(() => {
          this.isSaving = false;
        }),
      )
      .subscribe({
        next: (updatedOrder) => {
          this.selectedOrder = updatedOrder;
          this.successMessage = 'Statut mis à jour avec succès.';
          this.statusForm.patchValue({ status: updatedOrder.status });
          this.loadOrders();
        },
        error: () => {
          this.detailErrorMessage =
            'Impossible de mettre à jour le statut de la commande.';
        },
      });
  }

  closeDetail(): void {
    this.selectedOrder = null;
    this.detailErrorMessage = '';
    this.successMessage = '';
    this.statusForm.reset();
  }

  trackByOrderId(_: number, order: Order): number {
    return order.orderId;
  }
}
