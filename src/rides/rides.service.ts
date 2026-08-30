import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { RideRequest, CreateRideDto } from './rides.types';
import { DriversService } from '../drivers/drivers.service';
import { TripsService } from '../trips/trips.service';
import { FareService } from '../fare/fare.service';
import { haversineDistance } from '../utils/distance';

@Injectable()
export class RidesService {
  private rides: RideRequest[] = [];
  private rideCounter = 0;

  constructor(
    private readonly driversService: DriversService,
    private readonly tripsService: TripsService,
    private readonly fareService: FareService,
  ) {}

  private generateOtp(): string {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  createRide(dto: CreateRideDto): RideRequest {
    // Validate required fields
    if (!dto.customerId) {
      throw new BadRequestException('customerId is required');
    }
    if (!dto.driverId) {
      throw new BadRequestException('driverId is required');
    }
    if (!dto.pickup || typeof dto.pickup.latitude !== 'number' || typeof dto.pickup.longitude !== 'number') {
      throw new BadRequestException('Valid pickup location is required');
    }
    if (!dto.drop || typeof dto.drop.latitude !== 'number' || typeof dto.drop.longitude !== 'number') {
      throw new BadRequestException('Valid drop location is required');
    }

    // Verify driver exists and is available
    const driver = this.driversService.findById(dto.driverId);
    if (!driver.isAvailable) {
      throw new BadRequestException('Driver is no longer available.');
    }

    // Calculate fare if not provided by client
    const weightKg = dto.weight || 10;
    const fareEstimate = this.fareService.estimate(
      dto.pickup.latitude, dto.pickup.longitude,
      dto.drop.latitude, dto.drop.longitude,
      weightKg,
    );

    const fare = dto.fare || fareEstimate.fare;
    const otp = this.generateOtp();

    this.rideCounter++;
    const now = new Date().toISOString();

    const ride: RideRequest = {
      id: `R${this.rideCounter}`,
      customerId: dto.customerId,
      pickup: dto.pickup,
      drop: dto.drop,
      vehicleType: dto.vehicleType,
      weight: weightKg,
      fare,
      otp,
      status: 'REQUESTED',
      requestedDriverId: dto.driverId,
      createdAt: now,
      updatedAt: now,
    };

    this.rides.push(ride);
    return ride;
  }

  findById(rideId: string): RideRequest {
    const ride = this.rides.find((r) => r.id === rideId);
    if (!ride) {
      throw new NotFoundException(`Ride with ID ${rideId} not found`);
    }
    return ride;
  }

  getTripForRide(rideId: string) {
    return this.tripsService.getTripByRideId(rideId);
  }

  findPendingForDriver(driverId: string): RideRequest[] {
    // Refresh driver heartbeat — this is called every 3s by the driver app
    const driver = this.driversService.findById(driverId);
    driver.lastSeen = Date.now();

    const RIDE_EXPIRY_MS = 15_000; // 15 seconds for ride auto-expiry
    const now = Date.now();

    const pending = this.rides.filter(
      (r) => r.requestedDriverId === driverId && r.status === 'REQUESTED',
    );

    // Auto-expire rides older than 15 seconds
    for (const ride of pending) {
      const age = now - new Date(ride.createdAt).getTime();
      if (age > RIDE_EXPIRY_MS) {
        ride.status = 'CANCELLED';
        ride.updatedAt = new Date().toISOString();
      }
    }

    // Return only still-valid (non-expired) requests, newest first
    const valid = pending
      .filter((r) => r.status === 'REQUESTED')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Only show the latest one to the driver
    return valid.length > 0 ? [valid[0]] : [];
  }

  cancelRide(rideId: string): RideRequest {
    const ride = this.findById(rideId);

    if (ride.status !== 'REQUESTED') {
      throw new ConflictException(
        `Ride is already ${ride.status}. Cannot cancel.`,
      );
    }

    ride.status = 'CANCELLED';
    ride.updatedAt = new Date().toISOString();

    return ride;
  }

  acceptRide(rideId: string, driverId: string): RideRequest {
    const ride = this.findById(rideId);

    if (ride.status !== 'REQUESTED') {
      throw new ConflictException(
        `Ride is already ${ride.status}. Cannot accept.`,
      );
    }

    if (ride.requestedDriverId !== driverId) {
      throw new BadRequestException(
        'You are not the requested driver for this ride.',
      );
    }

    const driver = this.driversService.findById(driverId);
    if (!driver.isAvailable) {
      throw new ConflictException('Driver is no longer available.');
    }

    ride.status = 'ACCEPTED';
    ride.assignedDriverId = driverId;
    ride.updatedAt = new Date().toISOString();

    // Mark driver as unavailable (busy)
    this.driversService.updateAvailability(driverId, false);

    // Create the trip (with fare, weight, otp)
    this.tripsService.createTrip(ride);

    return ride;
  }

  rejectRide(rideId: string, driverId: string): RideRequest {
    const ride = this.findById(rideId);

    if (ride.status !== 'REQUESTED') {
      throw new ConflictException(
        `Ride is already ${ride.status}. Cannot reject.`,
      );
    }

    if (ride.requestedDriverId !== driverId) {
      throw new BadRequestException(
        'You are not the requested driver for this ride.',
      );
    }

    ride.status = 'REJECTED';
    ride.updatedAt = new Date().toISOString();

    return ride;
  }

  verifyOtp(rideId: string, otp: string): { valid: boolean } {
    const ride = this.findById(rideId);
    return { valid: ride.otp === otp };
  }
}
