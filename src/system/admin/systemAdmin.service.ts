import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { System } from '../entities/system.entity';
import { Repository } from 'typeorm';
import { CreateSystemRequestDto } from '../dto/createSystemRequest.dto';
import { isNegativeOrNotNumber } from 'src/utils/common';
import { systemError } from 'src/system/system.error';
import { AUTO_TRANSFER_DAYS_NAME } from 'src/config/payment.config';
import { UpdateTransferDayRequestDto } from 'src/system/dto/updateSettingRequest.dto';

@Injectable()
export class SystemAdminService {
  constructor(
    @InjectRepository(System)
    private readonly systemRepository: Repository<System>,
  ) {}

  async getSystem(): Promise<System[]> {
    return this.systemRepository.find();
  }

  async updateSystem(payload: CreateSystemRequestDto): Promise<void> {
    const system = await this.getSystem();

    if (payload.data.length > 0) {
      const promiseSystem = payload.data.map(async (item) => {
        const systemExist = system.find((s) => s.key === item.key);

        const data: Partial<System> = {
          id: systemExist?.id || undefined,
          key: item.key,
          value: item.value,
          isPrivate: item.isPrivate,
        };

        await this.systemRepository.save(data);
        return;
      });

      await Promise.all(promiseSystem);
    }
  }

  async updateAutoTransferDays(
    payload: UpdateTransferDayRequestDto,
  ): Promise<System> {
    const { days } = payload;

    const isInvalid = isNegativeOrNotNumber(days);
    if (isInvalid || Number(days) < 0) {
      throw new BadRequestException(systemError.INVALID_VALUE);
    }

    let setting = await this.systemRepository.findOne({
      where: { key: AUTO_TRANSFER_DAYS_NAME },
    });

    if (!setting) {
      setting = this.systemRepository.create({
        key: AUTO_TRANSFER_DAYS_NAME,
        value: days,
      });
    } else {
      setting.value = days;
    }
    return this.systemRepository.save(setting);
  }
}
