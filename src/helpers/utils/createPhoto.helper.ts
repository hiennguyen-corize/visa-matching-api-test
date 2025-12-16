import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { createFile } from './createFile.helper';

export function createPhoto(
  app: INestApplication,
  datasource: DataSource,
  count: number,
) {
  const newFiles = [];

  const tempFilePaths = createFile(count);

  const fileRepo = datasource.getRepository('file');

  for (const tempFilePath of tempFilePaths) {
    const newFile = fileRepo.create({
      originalName: 'photo',
      url: tempFilePath,
      size: '1000',
      isPublic: true,
      mimeType: 'jpg',
    });

    newFiles.push(newFile);
  }

  return fileRepo.save(newFiles);
}
