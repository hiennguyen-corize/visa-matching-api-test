import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';

@Module({
  imports: [TypeOrmModule.forFeature([VisaApplication])],
  controllers: [],
  providers: [],
  exports: [],
})
export class VisaApplicationProgressModule {}
