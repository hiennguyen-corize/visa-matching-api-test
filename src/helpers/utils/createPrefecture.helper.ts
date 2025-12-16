import { DataSource } from 'typeorm';
import { createRegion } from './createRegion.helper';
import { mockupPrefectureData } from '../mockups/geoLocations/mockerPrefecture.helper';
import { Prefecture } from 'src/geoLocations/entities/prefecture.entity';

export async function createPrefecture(
  dataSource: DataSource,
  count: number,
): Promise<Prefecture[]> {
  const prefectureRepo = dataSource.getRepository(Prefecture);

  const regions = await createRegion(dataSource, 1);

  const prefecture = await mockupPrefectureData(count, regions[0].id);

  return prefectureRepo.save(prefecture);
}
