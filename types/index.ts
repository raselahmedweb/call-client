// ── Auth ──────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  phoneNumber: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
}

// ── User ──────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  avatarUrl: string | null;
  bio: string | null;
  isOnline: boolean;
  lastSeen: string | null;
  isVerified: boolean;
  createdAt: string;
}

// ── Contact ───────────────────────────────────────────────────────────────────

export interface Contact extends User {
  nickname: string | null;
  contactId: string;
}

// ── Chat ──────────────────────────────────────────────────────────────────────

export type MessageType = 'TEXT' | 'IMAGE' | 'VIDEO' | 'FILE' | 'VOICE' | 'CALL_LOG';
export type MessageStatus = 'SENT' | 'DELIVERED' | 'READ';

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string | null;
  type: MessageType;
  mediaUrl: string | null;
  mediaMime: string | null;
  duration: number | null;
  isDeleted: boolean;
  status: MessageStatus;
  createdAt: string;
  sender: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
  tempId?: string; // client-side optimistic id
}

export interface ChatParticipant {
  userId: string;
  user: Pick<User, 'id' | 'fullName' | 'avatarUrl' | 'isOnline' | 'lastSeen'>;
}

export interface Chat {
  id: string;
  isGroup: boolean;
  groupName: string | null;
  groupAvatar: string | null;
  participants: ChatParticipant[];
  lastMessage: Pick<Message, 'id' | 'content' | 'type' | 'createdAt' | 'senderId' | 'isDeleted'> | null;
  peer: Pick<User, 'id' | 'fullName' | 'avatarUrl' | 'isOnline' | 'lastSeen'> | null;
  updatedAt: string;
}

// ── Call ──────────────────────────────────────────────────────────────────────

export type CallType = 'AUDIO' | 'VIDEO';
export type CallStatus = 'RINGING' | 'ACCEPTED' | 'REJECTED' | 'MISSED' | 'ENDED' | 'BUSY';

export interface Call {
  id: string;
  callerId: string;
  receiverId: string;
  type: CallType;
  status: CallStatus;
  startedAt: string | null;
  endedAt: string | null;
  duration: number | null;
  createdAt: string;
  caller: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
  receiver: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
}

// ── Notification ──────────────────────────────────────────────────────────────

export type NotificationType = 'MESSAGE' | 'CALL' | 'CONTACT_REQUEST' | 'SYSTEM';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  payload: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
}

// ── Media ─────────────────────────────────────────────────────────────────────

export interface UploadedMedia {
  url: string;
  publicId: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  duration?: number;
}

// ── WebRTC ────────────────────────────────────────────────────────────────────

export interface IncomingCall {
  callId: string;
  callerId: string;
  caller: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
  type: CallType;
  offer: RTCSessionDescriptionInit;
}

// ── Pagination ────────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}
