import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { System } from './entities/system.entity';
import { systemError } from './system.error';
import { UserRole } from 'src/users/types/user.type';

@Injectable()
export class SystemService {
  constructor(
    @InjectRepository(System)
    private readonly systemRepository: Repository<System>,
  ) {}

  async getSystemByKeys(req, queryKeys: string): Promise<System[]> {
    const keys = queryKeys.split(',');

    const systems = await this.systemRepository.find({
      where: {
        key: In(keys),
      },
    });

    if (!systems?.length) {
      throw new NotFoundException(systemError.SYSTEM_KEY_NOT_FOUND);
    }

    const foundKeys = systems.map((system) => system.key);
    const missingKeys = keys.filter((key) => !foundKeys.includes(key));

    if (missingKeys.length > 0) {
      throw new NotFoundException(systemError.MISSING_SOME_KEYS);
    }

    for (const system of systems) {
      if (system.isPrivate) {
        const user = req.user;
        const allowedRoles = [UserRole.ADMIN, UserRole.AGENCY];

        if (!user || !allowedRoles.includes(user.role)) {
          throw new ForbiddenException(systemError.NOT_AUTHORIZED);
        }
      }
    }

    return systems;
  }
}
