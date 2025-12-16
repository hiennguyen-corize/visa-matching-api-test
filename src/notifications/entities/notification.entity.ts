import { User } from 'src/users/entities/user.entity';
import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { NotificationType } from 'src/notifications/types/notificationType.type';
import { NotificationStatusType } from 'src/notifications/types/notificationStatusType.type';
import { BaseEntity } from 'src/common/entities/base.entity';

@Entity('notification')
export class Notification extends BaseEntity {
  @ManyToOne(() => User, (user) => user.notificationsAuthor, {
    eager: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'author_id' })
  author: User;

  @ManyToOne(() => User, (user) => user.notificationsReceiver, {
    eager: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'receiver_id' })
  receiver: User;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'boolean', default: false })
  isRead: boolean;

  @Column({ type: 'text', default: NotificationType.SYSTEM })
  type: NotificationType;

  @Column({ type: 'text', default: NotificationStatusType.INFO })
  status: NotificationStatusType;

  @Column({ type: 'jsonb', nullable: true })
  data: object;
}
