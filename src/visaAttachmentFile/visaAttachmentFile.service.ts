import { InjectRepository } from '@nestjs/typeorm';
import { VisaAttachmentFile } from './entities/visaAttachmentFile.entity';
import { DataSource, Repository } from 'typeorm';
import { CreateVisaAttachmentFileRequestDto } from './dto/CreateVisaAttachmentFileRequest.dto';
import { successMessage } from 'src/utils/common';
import { StorageService } from 'src/storages/storage.service';
import { VisaApplicationsService } from 'src/visaApplications/visaApplications.service';
import {
  BadRequestException,
  forwardRef,
  Inject,
  NotFoundException,
} from '@nestjs/common';
import { visaAttachmentFileError } from './visaAttachmentFile.error';
import { VisaApplication } from 'src/visaApplications/entities/visaApplication.entity';
import { User } from 'src/users/entities/user.entity';
import { UsersService } from 'src/users/user.service';
import { UserRole } from 'src/users/types/user.type';
import { ConsultationRequestsService } from 'src/consultationRequests/consultationRequests.service';
import { VisaFileType } from './types/visaFileType.type';

export class VisaAttachmentFileService {
  constructor(
    @InjectRepository(VisaAttachmentFile)
    private readonly visaAttachmentFileRepository: Repository<VisaAttachmentFile>,
    @InjectRepository(VisaApplication)
    private readonly visaApplicationRepository: Repository<VisaApplication>,

    private readonly storageService: StorageService,
    private readonly consultationRequestService: ConsultationRequestsService,
    private readonly usersService: UsersService,

    @Inject(forwardRef(() => VisaApplicationsService))
    private readonly visaApplicationService: VisaApplicationsService,

    private readonly dataSource: DataSource,
  ) {}

  async create(
    payload: CreateVisaAttachmentFileRequestDto,
    user: Pick<User, 'id' | 'role'>,
  ): Promise<{ message: string }> {
    const { fileId, visaApplicationId } = payload;

    const isAgency = user.role === UserRole.AGENCY;

    await Promise.all([
      this.storageService.findById(fileId),
      this.visaApplicationService.findById(visaApplicationId, user.id),
    ]);

    const newAttachmentFile = this.visaAttachmentFileRepository.create({
      file: { id: fileId },
      visaApplication: { id: visaApplicationId },
      type: isAgency ? VisaFileType.AGENCY : VisaFileType.USER,
    });

    await this.visaAttachmentFileRepository.save(newAttachmentFile);

    return successMessage;
  }

  async getDocumentsForVisaApplication(
    userId: User['id'],
    visaApplicationId: VisaApplication['id'],
  ) {
    const visaApplication = await this.visaApplicationService.findOne({
      where: {
        id: visaApplicationId,
      },
      relations: ['user', 'consultationRequest'],
    });

    if (!visaApplication) {
      throw new NotFoundException(
        visaAttachmentFileError.VISA_APPLICATION_NOT_FOUND,
      );
    }

    const user = await this.usersService.findById(userId);
    const isAgency = user.role === UserRole.AGENCY;
    const isAdmin = user.role === UserRole.ADMIN;

    if (!isAdmin) {
      if (!isAgency && visaApplication.user.id !== userId) {
        throw new BadRequestException(
          visaAttachmentFileError.INVALID_VISA_APPLICATION,
        );
      }

      if (isAgency) {
        const agencyId = user.agency.id;
        const consultationRequestId = visaApplication.consultationRequest.id;

        const consultationRequest =
          await this.consultationRequestService.findOne({
            where: { id: consultationRequestId, agency: { id: agencyId } },
          });

        if (!consultationRequest) {
          throw new BadRequestException(
            visaAttachmentFileError.INVALID_VISA_APPLICATION,
          );
        }
      }
    }

    const files = await this.visaAttachmentFileRepository.find({
      where: { visaApplication: { id: visaApplicationId } },
      relations: ['file'],
      order: { file: { createdAt: 'DESC' } },
    });

    const expiresInSecondsFile = 60 * 60 * 2;

    const filesWithSignedUrls = await Promise.all(
      files.map(async (attachment) => {
        const signedUrl = await this.storageService.generateSignedUrlForFile(
          attachment.file,
          false,
          expiresInSecondsFile,
        );

        return {
          ...attachment,
          file: {
            ...attachment.file,
            url: signedUrl,
          },
        };
      }),
    );

    return filesWithSignedUrls;
  }

  async generateDownloadUrlForDocument(
    userId: User['id'],
    visaApplicationId: VisaApplication['id'],
    documentId: VisaAttachmentFile['id'],
  ): Promise<{ signedUrl: string }> {
    const visaApplication = await this.visaApplicationRepository.findOne({
      where: {
        id: visaApplicationId,
      },
      relations: ['user', 'consultationRequest'],
    });

    if (!visaApplication) {
      throw new NotFoundException(
        visaAttachmentFileError.VISA_APPLICATION_NOT_FOUND,
      );
    }

    const user = await this.usersService.findById(userId);
    const isAgency = user.role === UserRole.AGENCY;

    if (!isAgency && visaApplication.user.id !== userId) {
      throw new BadRequestException(
        visaAttachmentFileError.INVALID_VISA_APPLICATION,
      );
    }

    if (isAgency) {
      const agencyId = user.agency.id;
      const consultationRequestId = visaApplication.consultationRequest.id;

      const consultationRequest = await this.consultationRequestService.findOne(
        {
          where: { id: consultationRequestId, agency: { id: agencyId } },
        },
      );

      if (!consultationRequest) {
        throw new BadRequestException(
          visaAttachmentFileError.INVALID_VISA_APPLICATION,
        );
      }
    }

    const attachment = await this.visaAttachmentFileRepository.findOne({
      where: {
        id: documentId,
        visaApplication: { id: visaApplicationId },
      },
      relations: ['file'],
    });
    if (!attachment) {
      throw new NotFoundException(
        visaAttachmentFileError.ATTACHMENT_FILE_NOT_FOUND,
      );
    }

    const file = attachment.file;

    if (file.isPublic) {
      return { signedUrl: file.url };
    }

    const signedUrl = await this.storageService.generateSignedUrlForFile(
      file,
      true,
    );
    return { signedUrl };
  }

  async deleteAttachmentFile(
    user: Pick<User, 'id' | 'role'>,
    fileId: number,
  ): Promise<void> {
    const visaAttachmentFile = await this.visaAttachmentFileRepository.findOne({
      where: { id: fileId },
      relations: ['file', 'visaApplication', 'visaApplication.user'],
    });

    if (!visaAttachmentFile) {
      throw new NotFoundException(
        visaAttachmentFileError.ATTACHMENT_FILE_NOT_FOUND,
      );
    }

    if (
      (visaAttachmentFile.type === VisaFileType.AGENCY &&
        user.role !== UserRole.AGENCY) ||
      (visaAttachmentFile.type === VisaFileType.USER &&
        (user.role !== UserRole.USER ||
          visaAttachmentFile.visaApplication.user.id !== user.id))
    ) {
      throw new BadRequestException(
        visaAttachmentFileError.INVALID_VISA_APPLICATION,
      );
    }

    await this.visaAttachmentFileRepository.delete(visaAttachmentFile.id);
  }
}
