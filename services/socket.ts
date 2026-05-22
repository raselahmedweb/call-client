import { io, Socket } from 'socket.io-client';
import { tokenStorage } from './tokenStorage';

const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL!;

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;

  async connect(): Promise<Socket> {
    if (this.socket?.connected) return this.socket;

    const token = await tokenStorage.getAccessToken();

    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 20000,
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    this.socket.on('connect_error', (err) => {
      console.error('Socket connect error:', err.message);
      this.reconnectAttempts++;
    });

    return this.socket;
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  emit(event: string, ...args: unknown[]): void {
    this.socket?.emit(event, ...args);
  }

  on(event: string, listener: (...args: unknown[]) => void): void {
    this.socket?.on(event, listener);
  }

  off(event: string, listener?: (...args: unknown[]) => void): void {
    this.socket?.off(event, listener);
  }

  joinChat(chatId: string): void {
    this.socket?.emit('chat:join', chatId);
  }

  leaveChat(chatId: string): void {
    this.socket?.emit('chat:leave', chatId);
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
  }
}

export const socketService = new SocketService();
