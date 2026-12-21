export interface LocalityInfo {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export const HYDERABAD_LOCALITIES: LocalityInfo[] = [
  { id: 'jubilee-hills', name: 'Jubilee Hills', lat: 17.4325, lng: 78.407 },
  { id: 'banjara-hills', name: 'Banjara Hills', lat: 17.4156, lng: 78.4347 },
  { id: 'gachibowli', name: 'Gachibowli', lat: 17.4401, lng: 78.3489 },
  { id: 'madhapur', name: 'Madhapur', lat: 17.4483, lng: 78.3915 },
  { id: 'kondapur', name: 'Kondapur', lat: 17.46, lng: 78.364 },
  { id: 'hitech-city', name: 'Hitech City', lat: 17.4435, lng: 78.3772 },
];

export const ALL_LOCALITIES_OPTION = 'Hyderabad';

export const RADIUS_OPTIONS_KM = [1, 3, 5, 10] as const;
export const RADAR_RANGE_OPTIONS_KM = [2, 5, 10, 15] as const;
