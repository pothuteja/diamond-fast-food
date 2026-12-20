import { Injectable, computed, signal } from '@angular/core';
import { MenuItem } from '../data/menu.data';

export interface LiveMenuItem extends Omit<MenuItem, 'id'> {
  id: string | number;
  available?: boolean;
}

export interface CartItem {
  item: LiveMenuItem;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private cartMap = signal<Record<string, CartItem>>({});

  items = computed(() => Object.values(this.cartMap()));
  totalItems = computed(() => this.items().reduce((sum, entry) => sum + entry.quantity, 0));
  totalPrice = computed(() => this.items().reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0));

  getQuantity(itemId: string | number): number {
    return this.cartMap()[String(itemId)]?.quantity ?? 0;
  }

  addItem(item: LiveMenuItem): void {
    const key = String(item.id);
    this.cartMap.update((current) => {
      const existing = current[key];
      return {
        ...current,
        [key]: {
          item,
          quantity: existing ? existing.quantity + 1 : 1
        }
      };
    });
  }

  decrementItem(itemId: string | number): void {
    const key = String(itemId);
    this.cartMap.update((current) => {
      const existing = current[key];
      if (!existing) return current;

      const updated = { ...current };
      if (existing.quantity <= 1) {
        delete updated[key];
      } else {
        updated[key] = { ...existing, quantity: existing.quantity - 1 };
      }
      return updated;
    });
  }

  syncPrices(liveMenu: LiveMenuItem[]): void {
    const priceMap = new Map(liveMenu.map((m) => [String(m.id), m]));
    this.cartMap.update((current) => {
      let changed = false;
      const next: Record<string, CartItem> = {};
      for (const [key, entry] of Object.entries(current)) {
        const fresh = priceMap.get(key);
        if (fresh && (fresh.price !== entry.item.price || fresh.name !== entry.item.name)) {
          changed = true;
          next[key] = {
            ...entry,
            item: { ...entry.item, name: fresh.name, price: fresh.price }
          };
        } else {
          next[key] = entry;
        }
      }
      return changed ? next : current;
    });
  }

  clearCart(): void {
    this.cartMap.set({});
  }
}