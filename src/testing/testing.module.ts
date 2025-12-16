import { Module } from '@nestjs/common';
import { TestingController } from './testing.controller';
import { TestingService } from './testing.service';
import { TestingGuard } from 'src/auth/guards/testing.guard';

@Module({
  controllers: [TestingController],
  providers: [TestingService, TestingGuard],
})
export class TestingModule {}
