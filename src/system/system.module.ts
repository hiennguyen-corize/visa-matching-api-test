import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { System } from './entities/system.entity';
import { SystemAdminController } from './admin/systemAdmin.controller';
import { SystemAdminService } from './admin/systemAdmin.service';
import { SystemController } from './system.controller';
import { SystemService } from './system.service';

@Module({
  imports: [TypeOrmModule.forFeature([System])],
  controllers: [SystemAdminController, SystemController],
  providers: [SystemAdminService, SystemService],
  exports: [SystemAdminService],
})
export class SystemModule {}
