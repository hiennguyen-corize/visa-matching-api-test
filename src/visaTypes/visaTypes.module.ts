import { Module } from '@nestjs/common';
import { VisaTypesService } from './visaTypes.service';
import { VisaTypesController } from './visaTypes.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VisaType } from './entities/visaType.entity';

@Module({
  imports: [TypeOrmModule.forFeature([VisaType])],
  controllers: [VisaTypesController],
  providers: [VisaTypesService],
  exports: [VisaTypesService],
})
export class VisaTypesModule {}
