import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { TestingService } from './testing.service';
import { AuthGuard } from '@nestjs/passport';
import { TestingGuard } from 'src/auth/guards/testing.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from 'src/users/types/user.type';
import { AuthenticatedRoles } from 'src/decorators/roles.decorator';

@ApiTags('Testing')
@ApiBearerAuth()
@Controller('testing')
@UseGuards(AuthGuard('jwt'), TestingGuard)
@AuthenticatedRoles(UserRole.ADMIN)
export class TestingController {
  constructor(private readonly testingService: TestingService) {}

  @Delete('clear-data/users/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async clearUserData(@Param('id', ParseIntPipe) id: number) {
    return this.testingService.clearUserData(id);
  }
}
