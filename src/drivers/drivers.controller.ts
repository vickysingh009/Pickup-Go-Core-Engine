import { Controller, Get, Patch, Param, Body, Query, BadRequestException } from '@nestjs/common';
import { DriversService } from './drivers.service';

@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Get()
  findAll() {
    return {
      success: true,
      drivers: this.driversService.findAll(),
    };
  }

  @Get('nearby')
  findNearby(
    @Query('lat') lat: string,
    @Query('lng') lng: string,
    @Query('radius') radius: string,
  ) {
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const radiusKm = radius ? parseFloat(radius) : 20; // Default 20km

    if (isNaN(latitude) || latitude < -90 || latitude > 90) {
      throw new BadRequestException('Invalid latitude');
    }
    if (isNaN(longitude) || longitude < -180 || longitude > 180) {
      throw new BadRequestException('Invalid longitude');
    }
    if (isNaN(radiusKm) || radiusKm <= 0) {
      throw new BadRequestException('Invalid radius');
    }

    const drivers = this.driversService.findNearby({
      latitude,
      longitude,
      radiusKm,
    });

    return {
      success: true,
      search: {
        latitude,
        longitude,
        radiusKm,
      },
      drivers,
    };
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    const driver = this.driversService.findById(id);
    return {
      success: true,
      driver,
    };
  }


  @Patch(':id/availability')
  updateAvailability(
    @Param('id') id: string,
    @Body('isAvailable') isAvailable: boolean,
  ) {
    if (typeof isAvailable !== 'boolean') {
      throw new BadRequestException('isAvailable must be a boolean');
    }
    
    const driver = this.driversService.updateAvailability(id, isAvailable);
    return {
      success: true,
      driver: {
        id: driver.id,
        isAvailable: driver.isAvailable,
      },
    };
  }

  @Patch(':id/location')
  updateLocation(
    @Param('id') id: string,
    @Body('latitude') latitude: number,
    @Body('longitude') longitude: number,
  ) {
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
       throw new BadRequestException('Latitude and longitude must be numbers');
    }

    const driver = this.driversService.updateLocation(id, latitude, longitude);
    return {
      success: true,
      driver: {
        id: driver.id,
        latitude: driver.latitude,
        longitude: driver.longitude,
      },
    };
  }
}
