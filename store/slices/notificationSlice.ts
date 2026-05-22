import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { AppNotification } from '../../types';

interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;
}

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: { notifications: [], unreadCount: 0 } as NotificationState,
  reducers: {
    setNotifications: (
      state,
      action: PayloadAction<{ notifications: AppNotification[]; unreadCount: number }>
    ) => {
      state.notifications = action.payload.notifications;
      state.unreadCount = action.payload.unreadCount;
    },
    incrementUnread: (state) => { state.unreadCount++; },
    clearUnread: (state) => { state.unreadCount = 0; },
  },
});

export const { setNotifications, incrementUnread, clearUnread } = notificationSlice.actions;
export default notificationSlice.reducer;
