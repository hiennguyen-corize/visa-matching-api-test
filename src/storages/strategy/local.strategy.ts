import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

import { StorageStrategy } from '../storage.type';
import { randomUUID } from 'crypto';
import { generateSafeFileName } from 'src/utils/file';
import { UploadResponseDto } from '../dto/uploadResponse.dto';
import { StorageHelper } from '../helper/storage.helper';

@Injectable()
export class LocalStorageStrategy implements StorageStrategy {
  private storageHelper = new StorageHelper();
  private readonly uploadPath = path.join(__dirname, '../../../uploads');

  async upload(file: Express.Multer.File): Promise<UploadResponseDto> {
    if (!fs.existsSync(this.uploadPath)) {
      fs.mkdirSync(this.uploadPath, { recursive: true });
    }

    const fileName = generateSafeFileName(file.originalname);

    const fileNameSlugSafe = `${Date.now()}-${randomUUID()}-${fileName.slugSafe}`;

    const filePath = path.join(this.uploadPath, fileNameSlugSafe);
    fs.writeFileSync(filePath, file.buffer);

    return {
      originalName: fileName.originalName,
      url: `${process.env.FILE_HOST}/uploads/${fileNameSlugSafe}`,
      mimeType: file.mimetype,
      size: file.size,
      isPublic: true,
    };
  }

  async uploadFiles(
    files: Express.Multer.File[],
  ): Promise<UploadResponseDto[]> {
    return await this.storageHelper.uploadFiles(
      files,
      true,
      this.upload.bind(this),
    );
  }

  async generateSignedUrl(key: string): Promise<string> {
    return `${key} local`;
  }
}
