// ── Call Slice ────────────────────────────────────────────────────────────────
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Call, IncomingCall, CallStatus } from '../../types';

interface CallState {
  incomingCall: IncomingCall | null;
  activeCall: { callId: string; type: 'AUDIO' | 'VIDEO'; peerId: string } | null;
  callHistory: Call[];
}

const callSlice = createSlice({
  name: 'call',
  initialState: { incomingCall: null, activeCall: null, callHistory: [] } as CallState,
  reducers: {
    setIncomingCall: (state, action: PayloadAction<IncomingCall | null>) => {
      state.incomingCall = action.payload;
    },
    setActiveCall: (state, action: PayloadAction<CallState['activeCall']>) => {
      state.activeCall = action.payload;
    },
    clearCall: (state) => {
      state.incomingCall = null;
      state.activeCall = null;
    },
  },
});

export const { setIncomingCall, setActiveCall, clearCall } = callSlice.actions;
export const callReducer = callSlice.reducer;

// ── Contact Slice ─────────────────────────────────────────────────────────────
import { createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../../services/api';
import type { Contact } from '../../types';

interface ContactState {
  contacts: Contact[];
  isLoading: boolean;
}

export const fetchContacts = createAsyncThunk('contacts/fetch', async () => {
  return api.get<Contact[]>('/contacts');
});

export const addContact = createAsyncThunk(
  'contacts/add',
  async (payload: { phoneNumber: string; nickname?: string }, { rejectWithValue }) => {
    try {
      return await api.post<Contact>('/contacts', payload);
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const removeContact = createAsyncThunk(
  'contacts/remove',
  async (contactId: string) => {
    await api.delete(`/contacts/${contactId}`);
    return contactId;
  }
);

const contactSlice = createSlice({
  name: 'contacts',
  initialState: { contacts: [], isLoading: false } as ContactState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchContacts.pending, (state) => { state.isLoading = true; })
      .addCase(fetchContacts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.contacts = action.payload;
      })
      .addCase(fetchContacts.rejected, (state) => { state.isLoading = false; })
      .addCase(addContact.fulfilled, (state, action) => {
        state.contacts.unshift(action.payload);
      })
      .addCase(removeContact.fulfilled, (state, action) => {
        state.contacts = state.contacts.filter((c) => c.contactId !== action.payload);
      });
  },
});

export const contactReducer = contactSlice.reducer;

// ── Presence Slice ─────────────────────────────────────────────────────────────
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
export const presenceReducer = presenceSlice.reducer;

// ── Notification Slice ────────────────────────────────────────────────────────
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
export const notificationReducer = notificationSlice.reducer;

// ── Default Exports (for store/index.ts) ─────────────────────────────────────
export default callSlice.reducer;
