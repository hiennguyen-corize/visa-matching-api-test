import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { NullableType } from 'src/utils/nullable.type';
import { FindOneOptions, Repository } from 'typeorm';
import { CreateVisaTypeRequestDto } from './dto/createVisaTypeRequest.dto';
import { UpdateVisaTypeRequestDto } from './dto/updateVisaTypeRequest.dto';
import { VisaType } from './entities/visaType.entity';
import { visaTypeError } from './visaTypes.error';
import { FIELD_NAME_VISA_TYPE } from 'src/utils/constants';
import { normalizeConvertLanguagesMulti } from 'src/utils/normalize';

@Injectable()
export class VisaTypesService {
  constructor(
    @InjectRepository(VisaType)
    private readonly visaTypeRepository: Repository<VisaType>,
  ) {}

  async findOne(
    conditions: FindOneOptions<VisaType>,
  ): Promise<NullableType<VisaType>> {
    return this.visaTypeRepository.findOne(conditions);
  }

  async findAll(lang: string): Promise<VisaType[]> {
    const visaTypes = await this.visaTypeRepository.find();

    visaTypes.forEach((visaType) => {
      const { name } = normalizeConvertLanguagesMulti({
        languages: visaType.translations,
        fieldNames: [FIELD_NAME_VISA_TYPE],
        defaults: {
          name: visaType.name,
        },
        currentLanguage: lang,
      });

      visaType.name = name;
    });

    return visaTypes;
  }

  async findById(
    id: VisaType['id'],
    lang: string,
  ): Promise<NullableType<VisaType>> {
    const visaType = await this.visaTypeRepository.findOne({
      where: { id },
    });

    if (visaType) {
      const { name } = normalizeConvertLanguagesMulti({
        languages: visaType.translations,
        fieldNames: [FIELD_NAME_VISA_TYPE],
        defaults: {
          [FIELD_NAME_VISA_TYPE]: visaType.name,
        },
        currentLanguage: lang,
      });
      visaType.name = name;

      return visaType;
    }
  }

  async create(payload: CreateVisaTypeRequestDto) {
    const { translations, type, name, documentsRequired } = payload;

    const existVisaType = await this.findOne({ where: { name } });

    if (existVisaType) {
      throw new ForbiddenException(visaTypeError.NAME_ALREADY_EXISTS);
    }

    const newVisaType = this.visaTypeRepository.create({
      type,
      translations,
      name,
      documentsRequired,
    });

    return this.visaTypeRepository.save(newVisaType);
  }

  async update(
    id: VisaType['id'],
    payload: UpdateVisaTypeRequestDto,
    lang: string,
  ): Promise<VisaType> {
    const { type, translations, name, documentsRequired } = payload;

    const visaType = await this.findOne({
      where: { id },
    });

    if (!visaType) {
      throw new NotFoundException(visaTypeError.VISA_TYPE_NOT_FOUND);
    }

    if (name && name !== visaType.name) {
      const existVisaType = await this.findOne({ where: { name } });

      if (existVisaType) {
        throw new ConflictException(visaTypeError.NAME_ALREADY_EXISTS);
      }
    }

    const updatedVisaType = {
      ...visaType,
      translations,
      type,
      name,
      documentsRequired,
    };

    await this.visaTypeRepository.update({ id }, updatedVisaType);

    return this.findById(id, lang);
  }

  async delete(id: VisaType['id']): Promise<void> {
    const visaType = await this.findOne({
      where: { id },
    });

    if (!visaType) {
      throw new NotFoundException(visaTypeError.VISA_TYPE_NOT_FOUND);
    }

    await this.visaTypeRepository.delete({ id });
  }
}
