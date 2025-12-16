import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { extname } from 'path';
import { storageErrorMessages } from '../storage.error';
import { fileConfig } from 'src/config/file.config';

@Injectable()
export class ValidateFilePipe implements PipeTransform {
  transform(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException(
        storageErrorMessages.FILE_IS_REQUIRED_AND_MUST_BE_A_VALID_FILE,
      );
    }

    const fileExt = extname(file.originalname).toLowerCase();

    if (!fileConfig.allowedExtensions.includes(fileExt)) {
      throw new BadRequestException(storageErrorMessages.FILE_IS_NOT_ALLOWED);
    }

    if (file.size > fileConfig.fileSize) {
      throw new BadRequestException(storageErrorMessages.FILE_TO_LARGE);
    }

    return file;
  }
}
