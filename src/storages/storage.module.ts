import { Module } from '@nestjs/common';
import { StorageService } from './storage.service';
import { S3StorageStrategy } from './strategy/s3.strategy';
import { LocalStorageStrategy } from './strategy/local.strategy';
import { Storage, StorageStrategy } from './storage.type';
import { TypeOrmModule } from '@nestjs/typeorm';
import { File } from './entities/file.entity';
import { StorageController } from './storage.controller';

@Module({
  imports: [TypeOrmModule.forFeature([File])],
  controllers: [StorageController],
  providers: [
    S3StorageStrategy,
    LocalStorageStrategy,
    {
      provide: 'STORAGE_STRATEGY',
      useFactory: (
        s3: S3StorageStrategy,
        local: LocalStorageStrategy,
      ): StorageStrategy => {
        return process.env.STORAGE_TYPE === Storage.S3 ? s3 : local;
      },
      inject: [S3StorageStrategy, LocalStorageStrategy],
    },
    StorageService,
  ],
  exports: [StorageService],
})
export class StorageModule {}
