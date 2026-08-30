import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { Trip, TripStatus } from './trips.types';
import { TripStateService } from './trip-state.service';
import { DriversService } from '../drivers/drivers.service';

@Injectable()
export class TripsService {
  private trips: Trip[] = [];
  private tripCounter = 0;

  constructor(
    private tripStateService: TripStateService,
    private driversService: DriversService
  ) {}

  createTrip(ride: any): Trip {
    this.tripCounter++;
    const now = new Date().toISOString();
    const trip: Trip = {
      id: `T${this.tripCounter}`,
      rideId: ride.id,
      customerId: ride.customerId,
      driverId: ride.assignedDriverId,
      pickup: ride.pickup,
      drop: ride.drop,
      status: 'DRIVER_ASSIGNED',
      weight: ride.weight,
      fare: ride.fare,
      otp: ride.otp,
      createdAt: now,
      updatedAt: now,
    };
    this.trips.push(trip);
    return trip;
  }

  getTrip(tripId: string): Trip {
    const trip = this.trips.find(t => t.id === tripId);
    if (!trip) {
      throw new NotFoundException(`Trip with ID ${tripId} not found`);
    }
    return trip;
  }

  getTripByRideId(rideId: string): Trip {
    const trip = this.trips.find(t => t.rideId === rideId);
    if (!trip) {
      throw new NotFoundException(`Trip for ride ${rideId} not found`);
    }
    return trip;
  }

  getActiveTripForCustomer(customerId: string): Trip | undefined {
    return this.trips.find(t => t.customerId === customerId && !['COMPLETED', 'CANCELLED'].includes(t.status));
  }

  getActiveTripForDriver(driverId: string): Trip | undefined {
    return this.trips.find(t => t.driverId === driverId && !['COMPLETED', 'CANCELLED'].includes(t.status));
  }

  private transition(tripId: string, driverId: string, nextStatus: TripStatus, timestampField: keyof Trip): Trip {
    const trip = this.getTrip(tripId);
    
    if (trip.driverId !== driverId) {
      throw new ForbiddenException('Only the assigned driver can perform this action');
    }
    
    this.tripStateService.validateTransition(trip.status, nextStatus);
    
    trip.status = nextStatus;
    trip.updatedAt = new Date().toISOString();
    
    (trip as any)[timestampField] = trip.updatedAt;
    
    if (nextStatus === 'COMPLETED') {
        this.driversService.updateAvailability(trip.driverId, true);
    }
    
    return trip;
  }

  arrive(tripId: string, driverId: string) { 
    return this.transition(tripId, driverId, 'DRIVER_ARRIVED', 'arrivedAt'); 
  }
  
  // OTP-based pickup confirmation
  confirmPickupWithOtp(tripId: string, driverId: string, otp: string) {
    const trip = this.getTrip(tripId);
    
    if (trip.driverId !== driverId) {
      throw new ForbiddenException('Only the assigned driver can perform this action');
    }

    if (trip.otp && trip.otp !== otp) {
      throw new BadRequestException('Invalid OTP. Please ask the customer for the correct code.');
    }
    
    return this.transition(tripId, driverId, 'PICKUP_VERIFIED', 'pickupVerifiedAt');
  }

  confirmPickup(tripId: string, driverId: string) { 
    return this.transition(tripId, driverId, 'PICKUP_VERIFIED', 'pickupVerifiedAt'); 
  }
  
  startTrip(tripId: string, driverId: string) { 
    return this.transition(tripId, driverId, 'IN_TRANSIT', 'startedAt'); 
  }
  
  startDrop(tripId: string, driverId: string) { 
    return this.transition(tripId, driverId, 'DROP_PROGRESS', 'updatedAt'); 
  }
  
  confirmDrop(tripId: string, driverId: string) { 
    return this.transition(tripId, driverId, 'DELIVERED', 'deliveredAt'); 
  }
  
  complete(tripId: string, driverId: string) { 
    return this.transition(tripId, driverId, 'COMPLETED', 'completedAt'); 
  }

  cancelTrip(tripId: string, initiator: 'CUSTOMER' | 'DRIVER', initiatorId: string, reason?: string) {
    const trip = this.getTrip(tripId);
    
    if (trip.status === 'CANCELLED') {
      throw new BadRequestException('Trip is already cancelled');
    }
    
    if (initiator === 'DRIVER' && trip.driverId !== initiatorId) {
       throw new ForbiddenException('Only the assigned driver can cancel');
    }
    if (initiator === 'CUSTOMER' && trip.customerId !== initiatorId) {
       throw new ForbiddenException('Only the requested customer can cancel');
    }

    this.tripStateService.validateTransition(trip.status, 'CANCELLED');
    
    trip.status = 'CANCELLED';
    trip.updatedAt = new Date().toISOString();
    trip.cancelledAt = trip.updatedAt;
    trip.cancelledBy = initiator;
    trip.cancellationReason = reason;
    
    this.driversService.updateAvailability(trip.driverId, true);
    
    return trip;
  }
}
