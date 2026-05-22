import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { api } from '../../services/api';
import type { Chat, Message } from '../../types';
import { v4 as uuidv4 } from 'uuid';

interface ChatState {
  chats: Chat[];
  messages: Record<string, Message[]>;
  activeChat: Chat | null;
  isLoadingChats: boolean;
  isLoadingMessages: Record<string, boolean>;
  typingUsers: Record<string, string[]>; // chatId → userIds
  hasMoreMessages: Record<string, boolean>;
  currentPages: Record<string, number>;
}

const initialState: ChatState = {
  chats: [],
  messages: {},
  activeChat: null,
  isLoadingChats: false,
  isLoadingMessages: {},
  typingUsers: {},
  hasMoreMessages: {},
  currentPages: {},
};

export const fetchChats = createAsyncThunk('chat/fetchChats', async () => {
  return api.get<Chat[]>('/chats');
});

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async ({ chatId, page = 1 }: { chatId: string; page?: number }) => {
    const result = await api.get<{ messages: Message[]; pagination: any }>(`/chats/${chatId}/messages`, { page, limit: 30 });
    return { chatId, ...result };
  }
);

export const getOrCreateDirectChat = createAsyncThunk(
  'chat/getOrCreateDirect',
  async (targetUserId: string) => {
    return api.post<Chat>('/chats/direct', { targetUserId });
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setActiveChat: (state, action: PayloadAction<Chat | null>) => {
      state.activeChat = action.payload;
    },

    // Optimistic: add message before server ack
    addOptimisticMessage: (state, action: PayloadAction<{ chatId: string; message: Omit<Message, 'id'> & { tempId: string } }>) => {
      const { chatId, message } = action.payload;
      if (!state.messages[chatId]) state.messages[chatId] = [];
      state.messages[chatId].push({ ...message, id: message.tempId, status: 'SENT' });
    },

    // Replace optimistic message with server-confirmed message
    confirmMessage: (state, action: PayloadAction<{ chatId: string; tempId: string; message: Message }>) => {
      const { chatId, tempId, message } = action.payload;
      const msgs = state.messages[chatId];
      if (!msgs) return;
      const idx = msgs.findIndex((m) => m.id === tempId);
      if (idx !== -1) msgs[idx] = message;
    },

    receiveMessage: (state, action: PayloadAction<Message>) => {
      const { chatId } = action.payload;
      if (!state.messages[chatId]) state.messages[chatId] = [];
      // Avoid duplicates
      const exists = state.messages[chatId].some((m) => m.id === action.payload.id);
      if (!exists) state.messages[chatId].push(action.payload);

      // Update last message in chat list
      const chat = state.chats.find((c) => c.id === chatId);
      if (chat) {
        chat.lastMessage = {
          id: action.payload.id,
          content: action.payload.content,
          type: action.payload.type,
          createdAt: action.payload.createdAt,
          senderId: action.payload.senderId,
          isDeleted: false,
        };
        // Bubble to top
        state.chats = [chat, ...state.chats.filter((c) => c.id !== chatId)];
      }
    },

    messageDeleted: (state, action: PayloadAction<{ messageId: string; chatId: string }>) => {
      const msgs = state.messages[action.payload.chatId];
      if (!msgs) return;
      const msg = msgs.find((m) => m.id === action.payload.messageId);
      if (msg) { msg.isDeleted = true; msg.content = null; }
    },

    updateMessageStatus: (state, action: PayloadAction<{ chatId: string; userId: string; status: 'DELIVERED' | 'READ' }>) => {
      const { chatId, userId, status } = action.payload;
      const msgs = state.messages[chatId];
      if (!msgs) return;
      msgs.forEach((m) => {
        if (m.senderId !== userId && m.status !== 'READ') m.status = status;
      });
    },

    setTyping: (state, action: PayloadAction<{ chatId: string; userId: string; isTyping: boolean }>) => {
      const { chatId, userId, isTyping } = action.payload;
      if (!state.typingUsers[chatId]) state.typingUsers[chatId] = [];
      if (isTyping) {
        if (!state.typingUsers[chatId].includes(userId)) {
          state.typingUsers[chatId].push(userId);
        }
      } else {
        state.typingUsers[chatId] = state.typingUsers[chatId].filter((id) => id !== userId);
      }
    },

    addChat: (state, action: PayloadAction<Chat>) => {
      const exists = state.chats.some((c) => c.id === action.payload.id);
      if (!exists) state.chats.unshift(action.payload);
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchChats.pending, (state) => { state.isLoadingChats = true; })
      .addCase(fetchChats.fulfilled, (state, action) => {
        state.isLoadingChats = false;
        state.chats = action.payload;
      })
      .addCase(fetchChats.rejected, (state) => { state.isLoadingChats = false; })

      .addCase(fetchMessages.pending, (state, action) => {
        state.isLoadingMessages[action.meta.arg.chatId] = true;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        const { chatId, messages, pagination } = action.payload;
        state.isLoadingMessages[chatId] = false;
        const page = action.meta.arg.page ?? 1;
        if (page === 1) {
          state.messages[chatId] = messages;
        } else {
          // Prepend older messages
          state.messages[chatId] = [...messages, ...(state.messages[chatId] ?? [])];
        }
        state.hasMoreMessages[chatId] = pagination.page < pagination.pages;
        state.currentPages[chatId] = pagination.page;
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.isLoadingMessages[action.meta.arg.chatId] = false;
      })

      .addCase(getOrCreateDirectChat.fulfilled, (state, action) => {
        const chat = action.payload;
        const exists = state.chats.some((c) => c.id === chat.id);
        if (!exists) state.chats.unshift(chat);
        state.activeChat = chat;
      });
  },
});

export const {
  setActiveChat,
  addOptimisticMessage,
  confirmMessage,
  receiveMessage,
  messageDeleted,
  updateMessageStatus,
  setTyping,
  addChat,
} = chatSlice.actions;
export default chatSlice.reducer;
