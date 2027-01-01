export type City = {
  code: string;
  name: string;
  /** Latitude in degrees (-90 .. 90) */
  lat: number;
  /** Longitude in degrees (-180 .. 180) */
  lng: number;
  /** Visual hierarchy on the map */
  tier: 1 | 2 | 3;
};

/** 地図に出す都市 */
export const CITIES: City[] = [
  { code: "TYO", name: "Tokyo", lat: 35.68, lng: 139.69, tier: 1 },
  { code: "SIN", name: "Singapore", lat: 1.35, lng: 103.82, tier: 1 },
  { code: "NYC", name: "New York", lat: 40.71, lng: -74.01, tier: 1 },
  { code: "SFO", name: "San Francisco", lat: 37.77, lng: -122.42, tier: 1 },
  { code: "LON", name: "London", lat: 51.51, lng: -0.13, tier: 1 },
  { code: "HKG", name: "Hong Kong", lat: 22.32, lng: 114.17, tier: 2 },
  { code: "BKK", name: "Bangkok", lat: 13.76, lng: 100.5, tier: 2 },
  { code: "SGN", name: "Ho Chi Minh", lat: 10.82, lng: 106.63, tier: 2 },
  { code: "SYD", name: "Sydney", lat: -33.87, lng: 151.21, tier: 2 },
  { code: "BER", name: "Berlin", lat: 52.52, lng: 13.4, tier: 2 },
  { code: "PAR", name: "Paris", lat: 48.86, lng: 2.35, tier: 2 },
  { code: "DXB", name: "Dubai", lat: 25.2, lng: 55.27, tier: 2 },
  { code: "TPE", name: "Taipei", lat: 25.03, lng: 121.57, tier: 3 },
  { code: "SEL", name: "Seoul", lat: 37.57, lng: 126.98, tier: 3 },
  { code: "KUL", name: "Kuala Lumpur", lat: 3.14, lng: 101.69, tier: 3 },
  { code: "JKT", name: "Jakarta", lat: -6.21, lng: 106.85, tier: 3 },
  { code: "OSA", name: "Osaka", lat: 34.69, lng: 135.5, tier: 3 },
  { code: "LAX", name: "Los Angeles", lat: 34.05, lng: -118.24, tier: 3 },
  { code: "SEA", name: "Seattle", lat: 47.61, lng: -122.33, tier: 3 },
  { code: "AMS", name: "Amsterdam", lat: 52.37, lng: 4.9, tier: 3 },
  { code: "MEL", name: "Melbourne", lat: -37.81, lng: 144.96, tier: 3 },
];

/** プロフィールの国名 → 地図上の代表都市 */
export const COUNTRY_CITY: Record<string, string> = {
  Japan: "TYO",
  Singapore: "SIN",
  "Hong Kong": "HKG",
  Thailand: "BKK",
  Vietnam: "SGN",
  "United States": "NYC",
  Indonesia: "JKT",
  Malaysia: "KUL",
  "United Kingdom": "LON",
  Germany: "BER",
  France: "PAR",
  Netherlands: "AMS",
  "United Arab Emirates": "DXB",
  Taiwan: "TPE",
  "South Korea": "SEL",
  Australia: "SYD",
};
