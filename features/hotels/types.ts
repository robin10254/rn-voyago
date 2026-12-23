import type { Poisha } from '@/utils/money';

export type Hotel = {
  id: string;
  name: string;
  city: string;
  address: string;
  rating: number;
  reviews: number;
  pricePerNight: Poisha;
  originalPrice: Poisha;
  imageUrl: string;
  /** Tiny placeholder string expo-image shows while the real image loads. */
  blurhash: string;
  amenities: string[];
  roomType: string;
  latitude: number;
  longitude: number;
  phone: string;
  website: string;
};
