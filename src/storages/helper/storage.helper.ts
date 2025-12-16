import appConfig from 'src/config/app.config';
import { UploadResponseDto } from '../dto/uploadResponse.dto';

export class StorageHelper {
  private async uploadInBatches<T>(
    files: Express.Multer.File[],
    isPublic: boolean,
    upload: (file: Express.Multer.File, isPublic: boolean) => Promise<T>,
  ): Promise<T[]> {
    const results: T[] = [];
    const fileChunks = this.chunkArray(files, appConfig.batchSize);

    for (const batch of fileChunks) {
      const batchResults = await Promise.all(
        batch.map((file) => upload(file, isPublic)),
      );
      results.push(...batchResults);
    }

    return results;
  }

  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const result: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      result.push(array.slice(i, i + chunkSize));
    }
    return result;
  }

  async uploadFiles(
    files: Express.Multer.File[],
    isPublic: boolean,
    upload: (
      file: Express.Multer.File,
      isPublic: boolean,
    ) => Promise<UploadResponseDto>,
  ): Promise<UploadResponseDto[]> {
    return await this.uploadInBatches(files, isPublic, upload);
  }
}
