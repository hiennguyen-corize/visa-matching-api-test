import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { ValidateFilePipe } from './validateFile.pipe';
import { storageErrorMessages } from 'src/storages/storage.error';

@Injectable()
export class ValidateFilesPipe implements PipeTransform {
  private readonly fileValidator = new ValidateFilePipe();

  transform(files: Express.Multer.File[]): Express.Multer.File[] {
    if (!files || !Array.isArray(files) || files.length === 0) {
      throw new BadRequestException(
        storageErrorMessages.FILE_IS_REQUIRED_AND_MUST_BE_A_VALID_FILE,
      );
    }

    const duplicatedFiles = new Set<string>();

    for (const file of files) {
      const key = `${file.originalname}-${file.size}`;
      if (duplicatedFiles.has(key)) {
        throw new BadRequestException(storageErrorMessages.FILE_IS_DUPLICATED);
      }
      duplicatedFiles.add(key);
    }

    return files.map((file) => this.fileValidator.transform(file));
  }
}
