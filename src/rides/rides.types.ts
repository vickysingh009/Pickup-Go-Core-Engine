export interface RideLocation {
  latitude: number;
  longitude: number;
  address?: string;
}

export type RideStatus = 'REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

export interface RideRequest {
  id: string;
  customerId: string;
  pickup: RideLocation;
  drop: RideLocation;
  vehicleType?: string;
  weight?: number;       // in kg
  fare?: number;         // in INR
  otp?: string;          // 4-digit OTP
  status: RideStatus;
  requestedDriverId: string;
  assignedDriverId?: string;
  createdAt: string;
  updatedAt: string;
}

export class CreateRideDto {
  customerId: string;
  driverId: string;
  pickup: RideLocation;
  drop: RideLocation;
  vehicleType?: string;
  weight?: number;       // in kg
  fare?: number;         // pre-calculated fare from client
}
