import { Injectable, BadRequestException } from '@nestjs/common';
import { TripStatus } from './trips.types';

@Injectable()
export class TripStateService {
  private allowedTransitions: Record<TripStatus, TripStatus[]> = {
    'DRIVER_ASSIGNED': ['DRIVER_ARRIVED', 'CANCELLED'],
    'DRIVER_ARRIVED': ['PICKUP_VERIFIED', 'CANCELLED'],
    'PICKUP_VERIFIED': ['IN_TRANSIT', 'CANCELLED'],
    'IN_TRANSIT': ['DROP_PROGRESS'],
    'DROP_PROGRESS': ['DELIVERED'],
    'DELIVERED': ['COMPLETED'],
    'COMPLETED': [],
    'CANCELLED': [],
  };

  validateTransition(current: TripStatus, next: TripStatus) {
    if (!this.allowedTransitions[current]?.includes(next)) {
      throw new BadRequestException(`Invalid trip state transition from ${current} to ${next}`);
    }
  }
}
