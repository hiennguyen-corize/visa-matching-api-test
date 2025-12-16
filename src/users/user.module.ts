import { forwardRef, Module } from '@nestjs/common';

import { UsersService } from './user.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserController } from './user.controller';
import { RatingsModule } from 'src/ratings/ratings.module';
import { AgencyModule } from 'src/agency/agency.module';
import { Agency } from 'src/agency/entities/agency.entity';
import { AdminUsersController } from './admin/userAdmin.controller';
import { AdminUsersService } from './admin/userAdmin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Agency]),
    RatingsModule,
    forwardRef(() => AgencyModule),
  ],
  controllers: [UserController, AdminUsersController],
  providers: [UsersService, AdminUsersService],
  exports: [UsersService, AdminUsersService],
})
export class UserModule {}
