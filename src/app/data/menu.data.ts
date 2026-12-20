export interface MenuItem {
  id: number | string;
  name: string;
  category: string;
  price: number;
  description: string;
  isVeg: boolean;
  bestseller?: boolean;
  image: string;
  available?: boolean;
}

export const SHOP_CONFIG = {
  name: 'Diamond Fast Food',
  tagline: 'Freshly Wok-Tossed • Hot & Spicy',
  location: 'Main Road, Near Korutla Bus Stand'
};