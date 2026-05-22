import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { api } from '../../services/api';
import type { Contact } from '../../types';

interface ContactState {
  contacts: Contact[];
  isLoading: boolean;
  error: string | null;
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

export const removeContact = createAsyncThunk('contacts/remove', async (contactId: string) => {
  await api.delete(`/contacts/${contactId}`);
  return contactId;
});

const contactSlice = createSlice({
  name: 'contacts',
  initialState: { contacts: [], isLoading: false, error: null } as ContactState,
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

export default contactSlice.reducer;
