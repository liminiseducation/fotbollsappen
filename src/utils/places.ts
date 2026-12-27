import { DEMO_MODE } from '../lib/supabase';

export interface Place { id: string; name: string; latitude: number; longitude: number }

/** One search per button press. Nominatim's terms forbid search-as-you-type. */
export async function findPlaces(title: string, area: string): Promise<Place[]> {
  if (DEMO_MODE) return [{ id: 'demo', name: `${title}, ${area}`, latitude: 59.317, longitude: 18.05 }];
  const params = new URLSearchParams({ q: `${title}, ${area}`, countrycodes: 'se', format: 'jsonv2', limit: '4', 'accept-language': 'sv' });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error('place_search_failed');
  const rows = await response.json() as { place_id: number; display_name: string; lat: string; lon: string }[];
  return rows.map(row => ({ id: String(row.place_id), name: row.display_name, latitude: Number(row.lat), longitude: Number(row.lon) }));
}
