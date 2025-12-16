import { Region } from 'src/geoLocations/entities/region.entity';
import { DataSource } from 'typeorm';
import { mockupRegionData } from '../mockups/geoLocations/mockerRegion.helper';

export async function createRegion(
  dataSource: DataSource,
  count: number,
): Promise<Region[]> {
  const regionRepo = dataSource.getRepository(Region);

  const regionData = mockupRegionData(count);

  return regionRepo.save(regionData);
}
