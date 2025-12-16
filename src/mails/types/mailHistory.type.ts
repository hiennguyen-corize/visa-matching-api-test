export type MailHistoryEntry = {
  authorId: number;
  receiverId: number;
  updatedAt: Date;
};

export type MailHistoryObject = {
  mailHistory: MailHistoryEntry[];
};
