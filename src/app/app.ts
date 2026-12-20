import { Component, OnInit, computed, inject, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MenuItem, SHOP_CONFIG } from './data/menu.data';
import { CartService, LiveMenuItem } from './services/cart.service';

export type StoreStatus = 'OPEN' | 'CLOSED';
export type OrderChannel = 'WhatsApp' | 'SMS';
export type { LiveMenuItem, MenuItem };

export interface StoreConfigResponse {
  status?: StoreStatus;
  phone?: string;
  menu?: LiveMenuItem[];
}

export interface OrderReceipt {
  channel: OrderChannel;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  totalItems: number;
  totalPrice: number;
  placedAt: string;
  returnedFromApp: boolean;
}

const STATUS_URL =
  'https://script.google.com/macros/s/AKfycbzkcSy2KfD_NglArsmfQGphOfi7ITdn1tkdLYBv3DWQyEpUvClSIA1MweUuXIzgsrdoAQ/exec?mode=json';

const DOOR_OPENED_KEY = 'diamond_door_opened';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private http = inject(HttpClient);
  cart = inject(CartService);
  shop = SHOP_CONFIG;
  currentYear = new Date().getFullYear();

  storeStatus = signal<StoreStatus>('OPEN');
  loadingStatus = signal(true);
  isStoreClosed = computed(() => !this.loadingStatus() && this.storeStatus() === 'CLOSED');
  ownerPhone = signal<string>('');
  menuList = signal<LiveMenuItem[]>([]);

  doorsOpen = signal(sessionStorage.getItem(DOOR_OPENED_KEY) === 'true');
  introFinished = signal(sessionStorage.getItem(DOOR_OPENED_KEY) === 'true');

  categories = computed(() => {
    const dynamicCats = Array.from(
      new Set(
        this.menuList()
          .filter((item) => item.available !== false)
          .map((item) => item.category)
      )
    );
    return ['All', ...dynamicCats];
  });
  selectedCategory = signal('All');
  vegOnly = signal(false);

  showCheckout = signal(false);
  orderReceipt = signal<OrderReceipt | null>(null);
  customerName = '';
  customerPhone = '';
  customerAddress = '';
  formError = signal('');

  private isStrictlyVeg(item: LiveMenuItem): boolean {
    const name = item.name.toLowerCase();
    const hasNonVegKeyword = /\b(chicken|egg|omelette|omlette|mutton|fish|prawn)\b/.test(name);
    if (hasNonVegKeyword) return false;
    return item.isVeg === true;
  }

  private resolveItemImage(item: LiveMenuItem): string {
    const name = item.name.toLowerCase();
    if (name.includes('chicken') && name.includes('manchuria')) {
      return '/images/chicken.jpeg.jpg';
    }
    if (name.includes('manchuria')) {
      return '/images/veg.webp';
    }
    return item.image;
  }

  toggleVegOnly(checked: boolean): void {
    this.vegOnly.set(checked);
    if (checked && this.filteredMenu().length === 0) {
      this.selectedCategory.set('All');
    }
  }

  filteredMenu = computed(() => {
    return this.menuList().filter((item) => {
      const isAvailable = item.available !== false;
      const matchesCategory = this.selectedCategory() === 'All' || item.category === this.selectedCategory();
      const matchesVeg = !this.vegOnly() || this.isStrictlyVeg(item);
      return isAvailable && matchesCategory && matchesVeg;
    });
  });

  ngOnInit(): void {
    this.refreshStoreStatus();
  }

 @HostListener('document:visibilitychange')
  onVisibilityChange(): void {
    if (!document.hidden && this.orderReceipt()) {
      const current = this.orderReceipt();
      if (current) {
        this.orderReceipt.set({ ...current, returnedFromApp: true });
        this.scrollToTop();
      }
    }
  }

  refreshStoreStatus(): void {
    this.loadingStatus.set(true);
    const cacheBustedUrl = `${STATUS_URL}&_t=${Date.now()}`;
    this.http.get<StoreConfigResponse>(cacheBustedUrl).subscribe({
      next: (res) => {
        this.storeStatus.set(res.status === 'CLOSED' ? 'CLOSED' : 'OPEN');
        if (typeof res.phone === 'string' && res.phone.trim()) {
          this.ownerPhone.set(res.phone.replace(/\D/g, ''));
        }
        const liveMenu = Array.isArray(res.menu)
          ? res.menu.map((item) => ({
              ...item,
              isVeg: this.isStrictlyVeg(item),
              image: this.resolveItemImage(item)
            }))
          : [];
        this.menuList.set(liveMenu);
        this.cart.syncPrices(liveMenu);
        this.loadingStatus.set(false);
      },
      error: (err) => {
        console.error('Failed to fetch store config:', err);
        this.menuList.set([]);
        this.loadingStatus.set(false);
      }
    });
  }

  openDoors(): void {
    this.doorsOpen.set(true);
    sessionStorage.setItem(DOOR_OPENED_KEY, 'true');
    setTimeout(() => {
      this.introFinished.set(true);
    }, 1100);
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private buildOrderMessage(): string | null {
    if (this.isStoreClosed()) {
      this.formError.set(`${this.shop.name} is currently closed. Orders are paused.`);
      return null;
    }

    if (!this.ownerPhone().trim()) {
      this.formError.set('Shop contact number is not configured right now. Please try again later.');
      return null;
    }

    if (!this.customerName.trim() || !this.customerPhone.trim() || !this.customerAddress.trim()) {
      this.formError.set('Please fill in your name, phone number, and delivery address.');
      return null;
    }
    this.formError.set('');

    const itemLines = this.cart.items()
      .map((entry, idx) => `${idx + 1}. ${entry.item.name} x ${entry.quantity} = ₹${entry.item.price * entry.quantity}`)
      .join('\n');

    return [
      `🍽️ *NEW ORDER - ${this.shop.name.toUpperCase()}*`,
      `------------------------`,
      itemLines,
      `------------------------`,
      `*Total Items:* ${this.cart.totalItems()}`,
      `*Grand Total:* ₹${this.cart.totalPrice()}`,
      ``,
      `👤 *Customer:* ${this.customerName.trim()}`,
      `📞 *Phone:* ${this.customerPhone.trim()}`,
      `📍 *Address:* ${this.customerAddress.trim()}`
    ].join('\n');
  }

private recordOrderAcknowledgement(channel: OrderChannel): void {
    this.orderReceipt.set({
      channel,
      customerName: this.customerName.trim(),
      customerPhone: this.customerPhone.trim(),
      customerAddress: this.customerAddress.trim(),
      totalItems: this.cart.totalItems(),
      totalPrice: this.cart.totalPrice(),
      placedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      returnedFromApp: false
    });

    // Reset menu & checkout to initial state
    this.cart.clearCart();
    this.selectedCategory.set('All');
    this.vegOnly.set(false);
    this.showCheckout.set(false);
    this.customerName = '';
    this.customerPhone = '';
    this.customerAddress = '';
    this.formError.set('');
    this.scrollToTop();
  }

  closeReceipt(): void {
    this.orderReceipt.set(null);
  }

  sendOrderViaWhatsApp(): void {
    if (this.isStoreClosed()) return;
    const message = this.buildOrderMessage();
    if (!message) return;

    this.recordOrderAcknowledgement('WhatsApp');
    const url = `https://wa.me/${this.ownerPhone()}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  }

  sendOrderViaSMS(): void {
    if (this.isStoreClosed()) return;
    const message = this.buildOrderMessage();
    if (!message) return;

    this.recordOrderAcknowledgement('SMS');
    const url = `sms:+${this.ownerPhone()}?body=${encodeURIComponent(message)}`;
    window.location.href = url;
  }
}