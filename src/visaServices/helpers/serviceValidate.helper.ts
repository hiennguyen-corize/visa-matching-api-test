import { Repository } from 'typeorm';
import { Service } from '../entities/visaService.entity';
import { NotFoundException } from '@nestjs/common';
import { visaServiceError } from '../visaService.error';
import { InjectRepository } from '@nestjs/typeorm';
import { VisaType } from 'src/visaTypes/entities/visaType.entity';
import { Prefecture } from 'src/geoLocations/entities/prefecture.entity';
import { File } from 'src/storages/entities/file.entity';
import { visaTypeError } from 'src/visaTypes/visaTypes.error';
import { VisaTypesService } from 'src/visaTypes/visaTypes.service';
import { GeoLocationService } from 'src/geoLocations/geoLocation.service';
import { StorageService } from 'src/storages/storage.service';

export class VisaServiceValidateHelper {
  constructor(
    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,

    private readonly visaTypeService: VisaTypesService,
    private readonly geoLocationService: GeoLocationService,
    private readonly storageService: StorageService,
  ) {}

  async validateExistingService(id: Service['id']) {
    const existingService = await this.serviceRepository.findOne({
      where: { id },
      relations: { agency: true },
    });

    if (!existingService) {
      throw new NotFoundException(visaServiceError.VISA_SERVICE_NOT_FOUND);
    }

    return existingService;
  }

  async validateExistingVisaType(id: VisaType['id']) {
    const visaType = await this.visaTypeService.findOne({
      where: { id },
    });

    if (id && !visaType) {
      throw new NotFoundException(visaTypeError.VISA_TYPE_NOT_FOUND);
    }

    return visaType;
  }

  async validateExistingPrefecture(id: Prefecture['id']) {
    const existingPrefecture = await this.geoLocationService.findOnePrefecture({
      where: { id },
    });

    if (id && !existingPrefecture) {
      throw new NotFoundException(visaServiceError.PREFECTURE_NOT_FOUND);
    }

    return existingPrefecture;
  }

  async validateExistingFile(fileId: File['id']) {
    const existingFile = await this.storageService.findOne({
      where: { id: fileId },
    });

    if (!existingFile) {
      throw new NotFoundException(visaServiceError.THUMBNAIL_NOT_FOUND);
    }
  }
}
