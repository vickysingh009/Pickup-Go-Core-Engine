export type TripStatus =
  | 'DRIVER_ASSIGNED'
  | 'DRIVER_ARRIVED'
  | 'PICKUP_VERIFIED'
  | 'IN_TRANSIT'
  | 'DROP_PROGRESS'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface Trip {
  id: string;
  rideId: string;
  customerId: string;
  driverId: string;
  
  pickup: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  
  drop: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  
  status: TripStatus;
  weight?: number;   // in kg
  fare?: number;     // in INR
  otp?: string;      // 4-digit OTP for pickup verification
  
  createdAt: string;
  updatedAt: string;
  
  arrivedAt?: string;
  pickupVerifiedAt?: string;
  startedAt?: string;
  deliveredAt?: string;
  completedAt?: string;
  
  cancelledAt?: string;
  cancelledBy?: 'CUSTOMER' | 'DRIVER';
  cancellationReason?: string;
}
