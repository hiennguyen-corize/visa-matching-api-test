import { UploadResponseDto } from './dto/uploadResponse.dto';

const Storage = {
  LOCAL: 'local',
  S3: 's3',
} as const;

type Storage = (typeof Storage)[keyof typeof Storage];

export { Storage };

export type StorageStrategy = {
  upload(
    file: Express.Multer.File,
    isPublic: boolean,
  ): Promise<UploadResponseDto>;

  uploadFiles(
    files: Express.Multer.File[],
    isPublic: boolean,
  ): Promise<UploadResponseDto[]>;

  generateSignedUrl(
    key: string,
    isDownload: boolean,
    expiresInSeconds?: number,
  ): Promise<string>;
};
