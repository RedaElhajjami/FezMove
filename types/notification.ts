export interface Notification {
  id: number;
  titre: string;
  message: string;
  type: string;
  lu: boolean;
  createdAt: string;
  userId: number;
}