import { ComplaintStatus } from 'src/complaints/types/complaint.type';
import { complaintNotificationMessages } from '../types/complaintNotification';

type Notification = { title: string; content: string };

export class ComplaintHelper {
  private static readonly statusToMessageMap: Record<
    ComplaintStatus,
    Notification
  > = {
    [ComplaintStatus.NEW]: complaintNotificationMessages.newComplaint,
    [ComplaintStatus.IN_PROGRESS]:
      complaintNotificationMessages.inProgressComplaint,
    [ComplaintStatus.RESOLVED]: complaintNotificationMessages.resolvedComplaint,
    [ComplaintStatus.CLOSED]: complaintNotificationMessages.closedComplaint,
  };

  async createNotificationComplaint(
    newStatus: ComplaintStatus,
  ): Promise<Notification | null> {
    return ComplaintHelper.statusToMessageMap[newStatus] ?? null;
  }
}
