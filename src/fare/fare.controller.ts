import { Controller, Get, Query, BadRequestException } from '@nestjs/common';
import { FareService } from './fare.service';

@Controller('fare')
export class FareController {
  constructor(private readonly fareService: FareService) {}

  @Get('estimate')
  estimate(
    @Query('pickupLat') pickupLat: string,
    @Query('pickupLng') pickupLng: string,
    @Query('dropLat') dropLat: string,
    @Query('dropLng') dropLng: string,
    @Query('weight') weight: string,
  ) {
    const pLat = parseFloat(pickupLat);
    const pLng = parseFloat(pickupLng);
    const dLat = parseFloat(dropLat);
    const dLng = parseFloat(dropLng);
    const weightKg = weight ? parseFloat(weight) : 10;

    if (isNaN(pLat) || isNaN(pLng) || isNaN(dLat) || isNaN(dLng)) {
      throw new BadRequestException('Valid pickup and drop coordinates are required');
    }

    const estimate = this.fareService.estimate(pLat, pLng, dLat, dLng, weightKg);
    return { success: true, ...estimate };
  }
}
