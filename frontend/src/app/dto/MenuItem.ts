export interface MenuItem {
    menuItemId: number;
    itemId?: number;
    name: string;
    price: number;
    restaurantId?: number;
    stock: number;
    imageUrl?: string;
}
