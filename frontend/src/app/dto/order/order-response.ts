export interface Order {
  orderId: number;
  userId: number;
  orderDate: string;
  totalAmount: number;
  status: OrderStatus | string;
  paymentStatus: string;
  recipientName: string;
  contactEmail: string;
  shippingAddress: string;
  contactPhone: string;
  items: OrderItem[];
}

export interface OrderItem {
  orderItemId: number;
  menuItemId: number;
  quantity: number;
  subtotal: number;
}

export enum OrderStatus {
  PENDING = 'PENDING',
  PREPARING = 'PREPARING',
  READY = 'READY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}
