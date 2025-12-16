import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Service } from './entities/visaService.entity';
import { VisaService } from './visaService.service';
import { VisaServiceController } from './visaService.controller';
import { VisaTypesModule } from 'src/visaTypes/visaTypes.module';
import { AgencyModule } from 'src/agency/agency.module';
import { UserModule } from 'src/users/user.module';
import { GeoLocationModule } from 'src/geoLocations/geoLocation.module';
import { VisaServiceSearchHelper } from './helpers/visaServiceSearch.helper';
import { StorageModule } from 'src/storages/storage.module';
import { VisaServiceValidateHelper } from './helpers/serviceValidate.helper';
import { Prefecture } from 'src/geoLocations/entities/prefecture.entity';
import { Region } from 'src/geoLocations/entities/region.entity';
import { Agency } from 'src/agency/entities/agency.entity';
import { VisaServiceAdminController } from './admin/visaServiceAdmin.controller';
import { VisaServiceAdminService } from './admin/visaServiceAdmin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Service, Prefecture, Region, Agency]),
    VisaTypesModule,
    GeoLocationModule,
    AgencyModule,
    UserModule,
    StorageModule,
  ],
  controllers: [VisaServiceController, VisaServiceAdminController],
  providers: [
    VisaService,
    VisaServiceSearchHelper,
    VisaServiceValidateHelper,
    VisaServiceAdminService,
  ],
  exports: [VisaService],
})
export class VisaServiceModule {}
