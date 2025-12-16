import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { StorageStrategy } from './storage.type';
import { InjectRepository } from '@nestjs/typeorm';
import { File } from './entities/file.entity';
import { DataSource, FindOneOptions, Repository } from 'typeorm';
import { NullableType } from 'src/utils/nullable.type';
import { storageErrorMessages } from './storage.error';
import { createTransaction } from 'src/utils/typeormTransaction';

@Injectable()
export class StorageService {
  constructor(
    @Inject('STORAGE_STRATEGY')
    private readonly strategy: StorageStrategy,
    @InjectRepository(File)
    private readonly fileRepository: Repository<File>,
    private readonly dataSource: DataSource,
  ) {}

  async findOne(conditions: FindOneOptions<File>): Promise<NullableType<File>> {
    return this.fileRepository.findOne(conditions);
  }

  async upload(file: Express.Multer.File, isPublic: boolean): Promise<File> {
    const res = await this.strategy.upload(file, isPublic);

    const newFile = await this.fileRepository.create({
      originalName: res.originalName,
      url: res.url,
      mimeType: res.mimeType,
      size: res.size,
      isPublic,
    });

    const fileResponse = await this.fileRepository.save(newFile);

    if (!isPublic) {
      const signedUrl = await this.generateSignedUrlForFile(
        fileResponse,
        false,
      );

      fileResponse.url = signedUrl;
    }

    return fileResponse;
  }

  async uploadFiles(
    files: Express.Multer.File[],
    isPublic: boolean,
  ): Promise<File[]> {
    let listFiles: File[];
    const runQuery = createTransaction(this.dataSource);

    await runQuery(async (queryBuilder) => {
      const res = await this.strategy.uploadFiles(files, isPublic);

      listFiles = await Promise.all(
        res.map(async (file) => {
          const newFile = this.fileRepository.create({
            originalName: file.originalName,
            url: file.url,
            mimeType: file.mimeType,
            size: file.size,
            isPublic,
          });

          return queryBuilder.manager.save(newFile);
        }),
      );
    });

    return listFiles;
  }

  async findById(id: File['id']): Promise<File> {
    const file = await this.fileRepository.findOne({ where: { id } });
    if (!file) {
      throw new NotFoundException(storageErrorMessages.FILE_NOT_FOUND);
    }

    return file;
  }

  async generateSignedUrlForFile(
    file: File | string,
    isDownload: boolean,
    expiresInSeconds?: number,
  ): Promise<string> {
    if (!file) {
      return '';
    }

    const url = typeof file === 'string' ? file : file.url;

    const urlObj = new URL(url);

    const key = urlObj.pathname.substring(1);

    return this.strategy.generateSignedUrl(key, isDownload, expiresInSeconds);
  }
}
