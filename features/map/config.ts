/** OpenStreetMap's own tiles are for development and light use. Set a paid or self-hosted server for launch. */
export const tileUrl = process.env.NEXT_PUBLIC_MAP_TILES || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export interface Point { latitude: number; longitude: number }
export interface Area extends Point { radius: number }
export const riyadh: Point = { latitude: 24.7136, longitude: 46.6753 };

/** Six decimals is about 10 cm, and is what the database keeps. */
export const roundPoint = (latitude: number, longitude: number): Point =>
  ({ latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)) });
