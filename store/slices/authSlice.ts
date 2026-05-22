import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { api } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import type { User, AuthTokens, RegisterPayload, VerifyOtpPayload } from '../../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  pendingEmail: string | null;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  pendingEmail: null,
};

export const register = createAsyncThunk(
  'auth/register',
  async (payload: RegisterPayload, { rejectWithValue }) => {
    try {
      return await api.post<{ userId: string; email: string }>('/auth/register', payload);
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const verifyOtp = createAsyncThunk(
  'auth/verifyOtp',
  async (payload: VerifyOtpPayload, { rejectWithValue }) => {
    try {
      const tokens = await api.post<AuthTokens>('/auth/verify-otp', payload);
      await tokenStorage.saveTokens(tokens.accessToken, tokens.refreshToken);
      const user = await api.get<User>('/users/me');
      return user;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const loadCurrentUser = createAsyncThunk(
  'auth/loadCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const token = await tokenStorage.getAccessToken();
      if (!token) return null;
      return await api.get<User>('/users/me');
    } catch {
      await tokenStorage.clearTokens();
      return null;
    }
  }
);

export const logout = createAsyncThunk('auth/logout', async () => {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (refreshToken) {
    await api.post('/auth/logout', { refreshToken }).catch(() => {});
  }
  await tokenStorage.clearTokens();
});

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async (data: Partial<Pick<User, 'fullName' | 'bio'>>, { rejectWithValue }) => {
    try {
      return await api.patch<User>('/users/me', data);
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setPendingEmail: (state, action: PayloadAction<string>) => {
      state.pendingEmail = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // register
      .addCase(register.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.pendingEmail = action.payload.email;
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // verifyOtp
      .addCase(verifyOtp.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(verifyOtp.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.pendingEmail = null;
      })
      .addCase(verifyOtp.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // loadCurrentUser
      .addCase(loadCurrentUser.fulfilled, (state, action) => {
        if (action.payload) {
          state.user = action.payload;
          state.isAuthenticated = true;
        }
      })
      // logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
      })
      // updateProfile
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { setPendingEmail, clearError, setUser } = authSlice.actions;
export default authSlice.reducer;
