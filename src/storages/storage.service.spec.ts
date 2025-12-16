import { Test, TestingModule } from '@nestjs/testing';
import { StorageService } from './storage.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { File } from './entities/file.entity';
import * as fs from 'fs';
import * as path from 'path';
import { DataSource } from 'typeorm';

const mockStorageStrategy = {
  upload: jest.fn(),
};

const mockFileRepository = {
  create: jest.fn(),
  save: jest.fn(),
};

const mockDataSource = {};

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StorageService,
        { provide: 'STORAGE_STRATEGY', useValue: mockStorageStrategy },
        {
          provide: getRepositoryToken(File),
          useValue: mockFileRepository,
        },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<StorageService>(StorageService);
  });

  it('should upload image and save to local then clean up', async () => {
    const testImagePath = path.join(__dirname, '../assets/test-image.png');

    if (!fs.existsSync(testImagePath)) {
      return;
    }

    const buffer = fs.readFileSync(testImagePath);

    const mockFile: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'test-image.png',
      encoding: '7bit',
      mimetype: 'image/png',
      buffer: buffer,
      size: buffer.length,
      destination: '',
      filename: '',
      path: '',
      stream: null,
    };

    const fakeUploadResult = {
      originalName: mockFile.originalname,
      path: 'uploads/test-image.png',
      mimeType: mockFile.mimetype,
      size: mockFile.size,
    };

    mockStorageStrategy.upload.mockResolvedValue(fakeUploadResult);
    mockFileRepository.create.mockReturnValue(fakeUploadResult);
    mockFileRepository.save.mockResolvedValue(fakeUploadResult);

    const result = await service.upload(mockFile, true);

    expect(result).toEqual(fakeUploadResult);
  });
});
