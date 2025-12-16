import { MailHistoryEntry } from 'src/mails/types/mailHistory.type';

export class MailHistoryHelper {
  async isMailHistoryEntryExist(
    mailHistory: MailHistoryEntry[],
    mailHistoryEntry: MailHistoryEntry,
  ): Promise<boolean> {
    return mailHistory.some(
      (entry) =>
        entry.authorId === mailHistoryEntry.authorId &&
        entry.receiverId === mailHistoryEntry.receiverId,
    );
  }

  async getLastUpdatedMailHistory(
    mailHistory: MailHistoryEntry[],
    mailHistoryEntry: MailHistoryEntry,
  ): Promise<Date> {
    return (
      mailHistory.find(
        (entry) =>
          entry.authorId === mailHistoryEntry.authorId &&
          entry.receiverId === mailHistoryEntry.receiverId,
      )?.updatedAt || new Date(0)
    );
  }

  async isSameDay(firstDate: Date, secondDate: Date): Promise<boolean> {
    return firstDate.toDateString() === secondDate.toDateString();
  }

  async updateMailHistoryEntry(
    mailHistory: MailHistoryEntry[],
    mailHistoryEntry: MailHistoryEntry,
    updatedAt: Date,
  ): Promise<void> {
    const entry = mailHistory.find(
      (entry) =>
        entry.authorId === mailHistoryEntry.authorId &&
        entry.receiverId === mailHistoryEntry.receiverId,
    );
    if (entry) {
      entry.updatedAt = updatedAt;
    }
  }
}
