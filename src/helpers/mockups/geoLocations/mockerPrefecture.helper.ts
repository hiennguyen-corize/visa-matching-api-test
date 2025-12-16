import { Region } from 'src/geoLocations/entities/region.entity';

export const mockupPrefectureData = (count: number, id: Region['id']) => {
  return Array.from({ length: count }, (_, index) => ({
    name: `Prefecture ${index}`,
    regionId: id,
  }));
};
