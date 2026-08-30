import { Controller, Get, Param, Post, Body, BadRequestException } from '@nestjs/common';
import { TripsService } from './trips.service';

@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Get(':tripId')
  getTrip(@Param('tripId') tripId: string) {
    const trip = this.tripsService.getTrip(tripId);
    return {
      success: true,
      trip,
    };
  }

  @Get('active/customer/:customerId')
  getActiveForCustomer(@Param('customerId') customerId: string) {
    const trip = this.tripsService.getActiveTripForCustomer(customerId);
    return { success: true, trip: trip || null };
  }

  @Get('active/driver/:driverId')
  getActiveForDriver(@Param('driverId') driverId: string) {
    const trip = this.tripsService.getActiveTripForDriver(driverId);
    return { success: true, trip: trip || null };
  }

  @Post(':tripId/arrive')
  arrive(@Param('tripId') tripId: string, @Body('driverId') driverId: string) {
    if (!driverId) throw new BadRequestException('driverId is required');
    return { success: true, trip: this.tripsService.arrive(tripId, driverId) };
  }

  @Post(':tripId/pickup/confirm')
  confirmPickup(@Param('tripId') tripId: string, @Body('driverId') driverId: string) {
    if (!driverId) throw new BadRequestException('driverId is required');
    return { success: true, trip: this.tripsService.confirmPickup(tripId, driverId) };
  }

  @Post(':tripId/pickup/verify-otp')
  confirmPickupWithOtp(
    @Param('tripId') tripId: string,
    @Body('driverId') driverId: string,
    @Body('otp') otp: string,
  ) {
    if (!driverId) throw new BadRequestException('driverId is required');
    if (!otp) throw new BadRequestException('otp is required');
    return { success: true, trip: this.tripsService.confirmPickupWithOtp(tripId, driverId, otp) };
  }

  @Post(':tripId/start')
  startTrip(@Param('tripId') tripId: string, @Body('driverId') driverId: string) {
    if (!driverId) throw new BadRequestException('driverId is required');
    return { success: true, trip: this.tripsService.startTrip(tripId, driverId) };
  }

  @Post(':tripId/drop/start')
  startDrop(@Param('tripId') tripId: string, @Body('driverId') driverId: string) {
    if (!driverId) throw new BadRequestException('driverId is required');
    return { success: true, trip: this.tripsService.startDrop(tripId, driverId) };
  }

  @Post(':tripId/drop/confirm')
  confirmDrop(@Param('tripId') tripId: string, @Body('driverId') driverId: string) {
    if (!driverId) throw new BadRequestException('driverId is required');
    return { success: true, trip: this.tripsService.confirmDrop(tripId, driverId) };
  }

  @Post(':tripId/complete')
  complete(@Param('tripId') tripId: string, @Body('driverId') driverId: string) {
    if (!driverId) throw new BadRequestException('driverId is required');
    return { success: true, trip: this.tripsService.complete(tripId, driverId) };
  }

  @Post(':tripId/cancel')
  cancelTrip(
    @Param('tripId') tripId: string, 
    @Body('customerId') customerId?: string,
    @Body('driverId') driverId?: string,
    @Body('reason') reason?: string
  ) {
    if (customerId) {
       return { success: true, trip: this.tripsService.cancelTrip(tripId, 'CUSTOMER', customerId, reason) };
    } else if (driverId) {
       return { success: true, trip: this.tripsService.cancelTrip(tripId, 'DRIVER', driverId, reason) };
    }
    throw new BadRequestException('customerId or driverId is required to cancel');
  }
}
