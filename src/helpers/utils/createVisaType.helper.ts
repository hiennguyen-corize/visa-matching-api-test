import { DataSource } from 'typeorm';
import { VisaType } from 'src/visaTypes/entities/visaType.entity';
import { mockupVisaTypesData } from 'src/helpers/mockups/visaTypes/mockupVisaTypes.helper';

export async function createVisaType(
  dataSource: DataSource,
  count = 1,
): Promise<VisaType[]> {
  const visaTypeRepo = dataSource.getRepository(VisaType);

  const existingVisaTypes = await visaTypeRepo.find();
  if (existingVisaTypes.length > 0) {
    return existingVisaTypes;
  }

  const visaTypeData = mockupVisaTypesData(count);
  return await visaTypeRepo.save(visaTypeRepo.create(visaTypeData));
}
