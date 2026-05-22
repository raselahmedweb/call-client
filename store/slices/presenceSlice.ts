import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface PresenceState {
  onlineUsers: Record<string, { isOnline: boolean; lastSeen: string | null }>;
}

const presenceSlice = createSlice({
  name: 'presence',
  initialState: { onlineUsers: {} } as PresenceState,
  reducers: {
    updatePresence: (
      state,
      action: PayloadAction<{ userId: string; isOnline: boolean; lastSeen: string | null }>
    ) => {
      state.onlineUsers[action.payload.userId] = {
        isOnline: action.payload.isOnline,
        lastSeen: action.payload.lastSeen,
      };
    },
  },
});

export const { updatePresence } = presenceSlice.actions;
export default presenceSlice.reducer;
