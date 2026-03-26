import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  UseGuards,
} from '@nestjs/common';
import { MapsService } from './maps.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GeocodeDto, ReverseGeocodeDto } from './dto/geocode.dto';
import { NearbyPlacesDto } from './dto/nearby-places.dto';

@Controller('maps')
@UseGuards(JwtAuthGuard)
export class MapsController {
  constructor(private mapsService: MapsService) {}

  @Get('search')
  async searchPlaces(
    @Query('q') query: string,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radius') radius?: string,
  ) {
    const location = lat && lng
      ? { lat: parseFloat(lat), lng: parseFloat(lng) }
      : undefined;

    return this.mapsService.searchPlaces(
      query,
      location,
      radius ? parseFloat(radius) : undefined,
    );
  }

  @Get('nearby')
  async findNearbyPlaces(@Query() query: NearbyPlacesDto) {
    return this.mapsService.findNearbyPlaces(
      parseFloat(query.lat),
      parseFloat(query.lng),
      query.radius,
      query.type,
    );
  }

  @Get('place/:placeId')
  async getPlaceDetails(@Param('placeId') placeId: string) {
    return this.mapsService.getPlaceDetails(placeId);
  }

  @Post('geocode')
  async geocodeAddress(@Body() geocodeDto: GeocodeDto) {
    return this.mapsService.geocodeAddress(geocodeDto.address);
  }

  @Post('reverse-geocode')
  async reverseGeocode(@Body() reverseGeocodeDto: ReverseGeocodeDto) {
    return this.mapsService.reverseGeocode(
      parseFloat(reverseGeocodeDto.lat),
      parseFloat(reverseGeocodeDto.lng),
    );
  }
}




