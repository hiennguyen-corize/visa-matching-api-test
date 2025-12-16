import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Region } from './entities/region.entity';
import { Prefecture } from './entities/prefecture.entity';
import { GeoLocationService } from './geoLocation.service';

@Module({
  imports: [TypeOrmModule.forFeature([Region, Prefecture])],
  providers: [GeoLocationService],
  exports: [GeoLocationService],
})
export class GeoLocationModule {}
