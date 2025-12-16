import { StorageHelper } from './../helper/storage.helper';
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import * as mime from 'mime-types';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { StorageStrategy } from '../storage.type';
import { UploadResponseDto } from '../dto/uploadResponse.dto';
import * as fs from 'fs';
import * as path from 'path';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { fileConfig } from 'src/config/file.config';

@Injectable()
export class S3StorageStrategy implements StorageStrategy {
  public readonly s3: S3Client;
  public readonly bucket: string;

  constructor() {
    this.s3 = new S3Client({
      region: process.env.AWS_REGION!,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    });
    this.bucket = process.env.AWS_BUCKET!;
  }

  private readonly folderType = {
    PUBLIC: 'public',
    PRIVATE: 'private',
  };

  private readonly uploadPath = path.join(__dirname, '../../../uploads');

  private storageHelper = new StorageHelper();

  async upload(
    file: Express.Multer.File,
    isPublic: boolean,
  ): Promise<UploadResponseDto> {
    const ext =
      mime.extension(file.mimetype) || path.extname(file.originalname) || '';

    const fileNameSlugSafe = `${Date.now()}-${randomUUID()}${ext ? '.' + ext : ''}`;

    const folder = isPublic ? this.folderType.PUBLIC : this.folderType.PRIVATE;

    const key = `${folder}/${fileNameSlugSafe}`;

    if (!fs.existsSync(this.uploadPath)) {
      fs.mkdirSync(this.uploadPath, { recursive: true });
    }

    const filePath = path.join(this.uploadPath, fileNameSlugSafe);
    await fs.promises.writeFile(filePath, file.buffer);

    const fileStream = fs.createReadStream(filePath);

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: fileStream,
      ContentType: file.mimetype,
    });

    await this.s3.send(command);

    await fs.promises.unlink(filePath);

    return {
      originalName: fileNameSlugSafe,
      url: `https://${this.bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`,
      mimeType: file.mimetype,
      size: file.size,
      isPublic,
    };
  }

  async uploadFiles(
    files: Express.Multer.File[],
    isPublic: boolean,
  ): Promise<UploadResponseDto[]> {
    return await this.storageHelper.uploadFiles(
      files,
      isPublic,
      this.upload.bind(this),
    );
  }

  async generateSignedUrl(
    key: string,
    isDownload: boolean = false,
    expiresInSeconds?: number,
  ): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ...(isDownload && { ResponseContentDisposition: 'attachment' }),
    });

    return await getSignedUrl(this.s3, command, {
      expiresIn: expiresInSeconds ?? fileConfig.expiresInSeconds,
    });
  }
}
