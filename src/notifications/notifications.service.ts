import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateNotificationDto } from './dto/CreateNotification.dto';
import { Notification } from './entities/notification.entity';
import { FindOptionsWhere, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { GetNotificationsRequestDto } from './dto/GetNotificationsRequest.dto';
import { GetNotificationsResponseDto } from './dto/GetNotificationsResponse.dto';
import { notificationError } from './notification.error';
import { User } from 'src/users/entities/user.entity';
import { CountNotificationRequestDto } from './dto/countNotificationRequest.dto';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {}
  async create(payload: CreateNotificationDto): Promise<Notification> {
    const { authorId, receiverId, title, content, data } = payload;

    const notification = this.notificationRepository.create({
      author: { id: authorId },
      receiver: { id: receiverId },
      title,
      content,
      data,
      ...payload,
    });

    return this.notificationRepository.save(notification);
  }

  async getNotificationsByUserId(
    req,
    query: GetNotificationsRequestDto,
  ): Promise<GetNotificationsResponseDto> {
    const userId = req.user.id;
    const { afterLastNotiId, limit } = query;

    const queryBuilder = this.notificationRepository
      .createQueryBuilder('notification')
      .leftJoin('notification.receiver', 'receiver')
      .leftJoin('notification.author', 'author')
      .select([
        'notification.id',
        'notification.title',
        'notification.content',
        'notification.isRead',
        'notification.type',
        'notification.status',
        'notification.data',
        'notification.createdAt',
        'notification.updatedAt',
      ])
      .addSelect(['receiver.id', 'receiver.avatar', 'receiver.fullName'])
      .addSelect(['author.id', 'author.avatar', 'author.fullName'])
      .where('notification.receiver_id = :userId', { userId })
      .orderBy('notification.createdAt', 'DESC')
      .limit(limit + 1);

    if (afterLastNotiId) {
      const afterNoti = await this.notificationRepository.findOneBy({
        id: afterLastNotiId,
      });

      if (afterNoti) {
        queryBuilder.andWhere('notification.createdAt < :afterDate', {
          afterDate: afterNoti.createdAt,
        });
      }
    }

    const items = await queryBuilder.getMany();
    const hasMore = items.length > limit;

    return {
      data: items.slice(0, limit),
      nextCursor: hasMore ? items[limit - 1].id : null,
      hasMore,
    };
  }

  async markAsRead(userId: User['id'], notificationId: number): Promise<void> {
    const notification = await this.notificationRepository.findOne({
      where: {
        id: notificationId,
        receiver: { id: userId },
      },
    });

    if (!notification) {
      throw new NotFoundException(notificationError.NOTIFICATION_NOT_FOUND);
    }

    if (notification.isRead) {
      return;
    }

    await this.notificationRepository.update(notification.id, { isRead: true });
  }

  async countByUserId(
    userId: User['id'],
    queries: CountNotificationRequestDto,
  ): Promise<number> {
    const { isRead } = queries;

    const where: FindOptionsWhere<Notification> = { receiver: { id: userId } };

    if (typeof isRead === 'boolean') {
      where.isRead = isRead;
    }

    return this.notificationRepository.count({ where });
  }
}
