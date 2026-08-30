import { Injectable } from '@nestjs/common';
import { haversineDistance } from '../utils/distance';

export interface FareEstimate {
  fare: number;         // total fare in INR (rounded)
  distanceKm: number;
  durationMin: number;  // estimated duration in minutes
  baseFare: number;
  perKmCharge: number;
  weightMultiplier: number;
  breakdown: {
    base: number;
    distance: number;
    weightSurcharge: number;
  };
}

@Injectable()
export class FareService {
  private readonly BASE_FARE = 30;          // INR
  private readonly PER_KM_RATE = 12;        // INR per km
  private readonly SPEED_KMH = 25;          // assumed average speed in city

  private getWeightMultiplier(weightKg: number): number {
    if (weightKg <= 5) return 1.0;
    if (weightKg <= 10) return 1.2;
    if (weightKg <= 25) return 1.5;
    if (weightKg <= 50) return 2.0;
    return 3.0;  // 100kg+
  }

  estimate(
    pickupLat: number,
    pickupLng: number,
    dropLat: number,
    dropLng: number,
    weightKg: number = 10,
  ): FareEstimate {
    const distanceKm = haversineDistance(pickupLat, pickupLng, dropLat, dropLng);
    const durationMin = Math.ceil((distanceKm / this.SPEED_KMH) * 60);
    const weightMultiplier = this.getWeightMultiplier(weightKg);

    const base = this.BASE_FARE;
    const distanceCharge = distanceKm * this.PER_KM_RATE;
    const subtotal = base + distanceCharge;
    const weightSurcharge = subtotal * (weightMultiplier - 1);
    const totalFare = Math.ceil(subtotal + weightSurcharge);

    return {
      fare: totalFare,
      distanceKm: Math.round(distanceKm * 10) / 10,
      durationMin,
      baseFare: this.BASE_FARE,
      perKmCharge: this.PER_KM_RATE,
      weightMultiplier,
      breakdown: {
        base: Math.ceil(base),
        distance: Math.ceil(distanceCharge),
        weightSurcharge: Math.ceil(weightSurcharge),
      },
    };
  }
}
