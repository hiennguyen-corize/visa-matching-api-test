import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Region } from './entities/region.entity';
import { FindManyOptions, FindOneOptions, Repository } from 'typeorm';
import { NullableType } from 'src/utils/nullable.type';
import { Prefecture } from './entities/prefecture.entity';

@Injectable()
export class GeoLocationService {
  constructor(
    @InjectRepository(Region)
    private readonly regionRepository: Repository<Region>,

    @InjectRepository(Prefecture)
    private readonly prefectureRepository: Repository<Prefecture>,
  ) {}

  async findOneRegion(
    conditions: FindOneOptions<Region>,
  ): Promise<NullableType<Region>> {
    return this.regionRepository.findOne(conditions);
  }

  async findOnePrefecture(
    conditions: FindOneOptions<Prefecture>,
  ): Promise<NullableType<Prefecture>> {
    return this.prefectureRepository.findOne(conditions);
  }

  async findManyPrefecture(
    conditions: FindManyOptions<Prefecture>,
  ): Promise<NullableType<Prefecture[]>> {
    return this.prefectureRepository.find(conditions);
  }
}
