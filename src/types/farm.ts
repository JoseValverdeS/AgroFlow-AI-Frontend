export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface Farm {
  id: string;
  ownerId: string;
  name: string;
  location: GeoPoint;
  areaHectares: number;
  zoneIds: string[];
  createdAt: string;
}
