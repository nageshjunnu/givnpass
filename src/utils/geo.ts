export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function fuzzLocation(lat: number, lng: number, seed: string): { lat: number; lng: number } {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const angle = ((h % 360) * Math.PI) / 180;
  const distanceKm = 0.28 + ((h >> 8) % 150) / 1000; // >= 280m privacy offset
  return {
    lat: Number((lat + (distanceKm * Math.cos(angle)) / 111).toFixed(5)),
    lng: Number(
      (lng + (distanceKm * Math.sin(angle)) / (111 * Math.cos((lat * Math.PI) / 180))).toFixed(5),
    ),
  };
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}
