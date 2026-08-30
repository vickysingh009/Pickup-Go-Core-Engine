export interface Driver {
  id: string;
  name: string;
  vehicleType: string;
  latitude: number;
  longitude: number;
  isAvailable: boolean;
  lastSeen?: number; // timestamp (Date.now()) of last activity
}

export interface NearbyDriverResult extends Driver {
  distanceKm: number;
}

export interface NearbySearchParams {
  latitude: number;
  longitude: number;
  radiusKm: number;
}
