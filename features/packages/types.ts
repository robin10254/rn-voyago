import type { Poisha } from '@/utils/money';

export type HolidayPackage = {
  id: string;
  title: string;
  destination: string;
  nights: number;
  price: Poisha;
  originalPrice: Poisha;
  imageUrl: string;
  blurhash: string;
  highlights: string[];
  inclusions: string[];
};
