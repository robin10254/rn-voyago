/**
 * Static catalogue for the mock backend. In a real app all of this lives in
 * the server's database; the app never ships prices or inventory.
 */
import type { Airport } from '@/features/flights/types';
import type { Hotel } from '@/features/hotels/types';
import type { HolidayPackage } from '@/features/packages/types';

export const AIRPORTS: Airport[] = [
  { code: 'DAC', city: 'Dhaka', name: 'Hazrat Shahjalal Intl', country: 'Bangladesh', tz: 'Asia/Dhaka' },
  { code: 'CXB', city: "Cox's Bazar", name: "Cox's Bazar Airport", country: 'Bangladesh', tz: 'Asia/Dhaka' },
  { code: 'CGP', city: 'Chattogram', name: 'Shah Amanat Intl', country: 'Bangladesh', tz: 'Asia/Dhaka' },
  { code: 'ZYL', city: 'Sylhet', name: 'Osmani Intl', country: 'Bangladesh', tz: 'Asia/Dhaka' },
  { code: 'JSR', city: 'Jashore', name: 'Jashore Airport', country: 'Bangladesh', tz: 'Asia/Dhaka' },
  { code: 'SPD', city: 'Saidpur', name: 'Saidpur Airport', country: 'Bangladesh', tz: 'Asia/Dhaka' },
  { code: 'BKK', city: 'Bangkok', name: 'Suvarnabhumi', country: 'Thailand', tz: 'Asia/Bangkok' },
  { code: 'DXB', city: 'Dubai', name: 'Dubai Intl', country: 'UAE', tz: 'Asia/Dubai' },
  { code: 'SIN', city: 'Singapore', name: 'Changi', country: 'Singapore', tz: 'Asia/Singapore' },
  { code: 'KUL', city: 'Kuala Lumpur', name: 'KLIA', country: 'Malaysia', tz: 'Asia/Kuala_Lumpur' },
  { code: 'CCU', city: 'Kolkata', name: 'Netaji Subhas Chandra Bose Intl', country: 'India', tz: 'Asia/Kolkata' },
  { code: 'DOH', city: 'Doha', name: 'Hamad Intl', country: 'Qatar', tz: 'Asia/Qatar' },
  { code: 'IST', city: 'Istanbul', name: 'Istanbul Airport', country: 'Türkiye', tz: 'Europe/Istanbul' },
  { code: 'LHR', city: 'London', name: 'Heathrow', country: 'United Kingdom', tz: 'Europe/London' },
  { code: 'JED', city: 'Jeddah', name: 'King Abdulaziz Intl', country: 'Saudi Arabia', tz: 'Asia/Riyadh' },
];

type AirlineSeed = { code: string; name: string; phone: string; website: string };

export const DOMESTIC_AIRLINES: AirlineSeed[] = [
  { code: 'BG', name: 'Biman Bangladesh', phone: '+8809609000000', website: 'https://www.biman-airlines.com' },
  { code: 'BS', name: 'US-Bangla Airlines', phone: '+8809610000000', website: 'https://usbair.com' },
  { code: 'VQ', name: 'Novoair', phone: '+8809610000001', website: 'https://www.flynovoair.com' },
  { code: '2A', name: 'Air Astra', phone: '+8809610000002', website: 'https://airastra.com' },
];

export const INTERNATIONAL_AIRLINES: AirlineSeed[] = [
  DOMESTIC_AIRLINES[0],
  DOMESTIC_AIRLINES[1],
  { code: 'EK', name: 'Emirates', phone: '+8809610000003', website: 'https://www.emirates.com' },
  { code: 'QR', name: 'Qatar Airways', phone: '+8809610000004', website: 'https://www.qatarairways.com' },
  { code: 'SQ', name: 'Singapore Airlines', phone: '+8809610000005', website: 'https://www.singaporeair.com' },
  { code: 'TG', name: 'Thai Airways', phone: '+8809610000006', website: 'https://www.thaiairways.com' },
  { code: 'TK', name: 'Turkish Airlines', phone: '+8809610000007', website: 'https://www.turkishairlines.com' },
];

const BLURHASH = 'L6PZfSi_.AyE_3t7t7R**0o#DgR4';
const img = (id: string) => `https://images.unsplash.com/photo-${id}?w=800&q=60&auto=format`;

export const HOTELS: Hotel[] = [
  {
    id: 'ht-001', name: 'Sayeman Beach Resort', city: "Cox's Bazar", address: 'Marine Drive, Kolatoli',
    rating: 4.8, reviews: 342, pricePerNight: 850000, originalPrice: 970000,
    imageUrl: img('1566073771259-6a8506099945'), blurhash: BLURHASH,
    amenities: ['Infinity pool', 'Breakfast', 'Sea view', 'Free WiFi'], roomType: 'Deluxe Sea View King',
    latitude: 21.4123, longitude: 91.9819, phone: '+8801755000001', website: 'https://www.sayemanresort.com',
  },
  {
    id: 'ht-002', name: 'Long Beach Hotel', city: "Cox's Bazar", address: '14 Kolatoli Road',
    rating: 4.5, reviews: 289, pricePerNight: 590000, originalPrice: 670000,
    imageUrl: img('1571896349842-33c89424de2d'), blurhash: BLURHASH,
    amenities: ['Indoor pool', 'Gym & spa', 'Breakfast', 'Airport shuttle'], roomType: 'Premier Double',
    latitude: 21.429, longitude: 91.978, phone: '+8801755000002', website: 'https://www.longbeachhotel-bd.com',
  },
  {
    id: 'ht-003', name: 'Grand Sultan Tea Resort', city: 'Sreemangal', address: 'Radhanagar, Sreemangal',
    rating: 4.9, reviews: 420, pricePerNight: 1450000, originalPrice: 1700000,
    imageUrl: img('1520250497591-112f2f40a3f4'), blurhash: BLURHASH,
    amenities: ['Golf course', '3 pools', 'Organic breakfast', 'Spa'], roomType: 'King Tea View Suite',
    latitude: 24.295, longitude: 91.727, phone: '+8801755000003', website: 'https://www.grandsultanresort.com',
  },
  {
    id: 'ht-004', name: 'Radisson Blu Water Garden', city: 'Dhaka', address: 'Airport Road, Cantonment',
    rating: 4.7, reviews: 512, pricePerNight: 1650000, originalPrice: 1850000,
    imageUrl: img('1542314831-068cd1dbfeeb'), blurhash: BLURHASH,
    amenities: ['Spa', 'Heated pool', 'Buffet', 'Airport pickup'], roomType: 'Superior King',
    latitude: 23.816, longitude: 90.41, phone: '+8801755000004', website: 'https://www.radissonhotels.com',
  },
  {
    id: 'ht-005', name: 'Pan Pacific Sonargaon', city: 'Dhaka', address: 'Kawran Bazar',
    rating: 4.6, reviews: 610, pricePerNight: 1390000, originalPrice: 1500000,
    imageUrl: img('1551882547-ff40c63fe5fa'), blurhash: BLURHASH,
    amenities: ['Pool', 'Business center', 'Breakfast', 'Free WiFi'], roomType: 'Deluxe King',
    latitude: 23.751, longitude: 90.392, phone: '+8801755000005', website: 'https://www.panpacific.com',
  },
  {
    id: 'ht-006', name: 'Rose View Hotel', city: 'Sylhet', address: 'Shahjalal Upashahar',
    rating: 4.6, reviews: 198, pricePerNight: 620000, originalPrice: 695000,
    imageUrl: img('1582719478250-c89cae4dc85b'), blurhash: BLURHASH,
    amenities: ['Rooftop pool', 'Breakfast', 'Fitness', 'Banquet'], roomType: 'Executive Suite',
    latitude: 24.879, longitude: 91.889, phone: '+8801755000006', website: 'https://www.roseviewhotel.com',
  },
  {
    id: 'ht-007', name: 'Radisson Blu Bay View', city: 'Chattogram', address: 'SS Khaled Road',
    rating: 4.5, reviews: 330, pricePerNight: 1150000, originalPrice: 1300000,
    imageUrl: img('1564501049412-61c2a3083791'), blurhash: BLURHASH,
    amenities: ['Bay view', 'Pool', 'Buffet', 'Gym'], roomType: 'Bay View King',
    latitude: 22.343, longitude: 91.821, phone: '+8801755000007', website: 'https://www.radissonhotels.com',
  },
  {
    id: 'ht-008', name: 'Sajek Cloud Resort', city: 'Sajek', address: 'Ruilui Para, Sajek Valley',
    rating: 4.4, reviews: 156, pricePerNight: 450000, originalPrice: 520000,
    imageUrl: img('1496417263034-38ec4f0b665a'), blurhash: BLURHASH,
    amenities: ['Cloud view', 'Bonfire', 'Breakfast'], roomType: 'Hill View Cottage',
    latitude: 23.382, longitude: 92.293, phone: '+8801755000008', website: 'https://example.com',
  },
];

export const PACKAGES: HolidayPackage[] = [
  {
    id: 'pkg-001', title: 'Sajek Valley Cloud Kingdom', destination: 'Sajek, Rangamati', nights: 2,
    price: 750000, originalPrice: 890000, imageUrl: img('1506905925346-21bda4d32df4'), blurhash: BLURHASH,
    highlights: ['4x4 mountain ride', 'Helipad sunset', 'Konglak Para trek'],
    inclusions: ['Transport', 'Resort stay', 'Breakfast & dinner', 'Local guide'],
  },
  {
    id: 'pkg-002', title: "Cox's Bazar & Saint Martin", destination: "Cox's Bazar", nights: 3,
    price: 1280000, originalPrice: 1490000, imageUrl: img('1507525428034-b723cf961d3e'), blurhash: BLURHASH,
    highlights: ['Sea cruise', 'Chera Dwip corals', 'Marine Drive jeep safari'],
    inclusions: ['Cruise tickets', 'Beach resort', 'All meals', 'Jeep'],
  },
  {
    id: 'pkg-003', title: 'Sundarbans Mangrove Safari', destination: 'Sundarbans, Khulna', nights: 3,
    price: 1150000, originalPrice: 1350000, imageUrl: img('1441974231531-c6227db76b6e'), blurhash: BLURHASH,
    highlights: ['Boat stay', 'Kotka wildlife walk', 'Tiger watchtower'],
    inclusions: ['AC cabin boat', 'Forest permits', 'All meals', 'Naturalist guide'],
  },
  {
    id: 'pkg-004', title: 'Sreemangal Tea Trail', destination: 'Sreemangal', nights: 1,
    price: 590000, originalPrice: 720000, imageUrl: img('1470770841072-f978cf4d019e'), blurhash: BLURHASH,
    highlights: ['Lawachara forest', 'Madhabpur lake', '7-layer tea'],
    inclusions: ['Bungalow stay', 'Breakfast & BBQ', 'Sightseeing', 'Guide'],
  },
];

/** Fake directory so "Send money" can show who you're paying. */
export const CONTACT_NAMES = [
  'Rahim Uddin', 'Karim Ahmed', 'Nusrat Jahan', 'Tanvir Hasan', 'Farhana Akter',
  'Sabbir Rahman', 'Mitu Khan', 'Arif Hossain', 'Sadia Islam', 'Imran Kabir',
];
