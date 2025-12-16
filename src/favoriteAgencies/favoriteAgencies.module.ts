import { Module } from '@nestjs/common';
import { FavoriteAgency } from './entities/favoriteAgency.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FavoriteAgenciesController } from './favoriteAgencies.controller';
import { FavoriteAgenciesService } from './favoriteAgencies.service';
import { AgencyModule } from 'src/agency/agency.module';
import { FavoriteAgencyHelper } from './helper/favoriteAgencies.helper';

@Module({
  imports: [TypeOrmModule.forFeature([FavoriteAgency]), AgencyModule],
  controllers: [FavoriteAgenciesController],
  providers: [FavoriteAgenciesService, FavoriteAgencyHelper],
})
export class FavoriteAgenciesModule {}
