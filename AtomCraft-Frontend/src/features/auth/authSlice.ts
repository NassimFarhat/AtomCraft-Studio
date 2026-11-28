import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { PlanId } from "@atomcraft-studio/shared";
import { authApi, usersApi } from "@/services/api";
import { ApiError } from "@/services/http";
import type { AsyncStatus, Session, Usage, User } from "@/types";

export interface AuthState {
  user: User | null;
  usage: Usage | null;
  /** Short-lived access token. Kept in memory only: never persisted. */
  accessToken: string | null;
  status: AsyncStatus;
  error: string | null;
  /** True once the app has tried to restore a session from the refresh cookie. */
  restored: boolean;
}

export const authInitialState: AuthState = {
  user: null,
  usage: null,
  accessToken: null,
  status: "idle",
  error: null,
  restored: false,
};

const messageOf = (error: unknown): string =>
  error instanceof ApiError ? error.message : "Something went wrong. Please try again.";

export const login = createAsyncThunk<Session, { email: string; password: string }, { rejectValue: string }>(
  "auth/login",
  async (input, { rejectWithValue }) => {
    try {
      return await authApi.login(input);
    } catch (error) {
      return rejectWithValue(messageOf(error));
    }
  },
);

export const register = createAsyncThunk<
  Session,
  { email: string; password: string; displayName: string },
  { rejectValue: string }
>("auth/register", async (input, { rejectWithValue }) => {
  try {
    return await authApi.register(input);
  } catch (error) {
    return rejectWithValue(messageOf(error));
  }
});

/** Silent sign-in from the httpOnly refresh cookie, run once at startup. */
export const restoreSession = createAsyncThunk<Session | null>("auth/restore", async () => {
  try {
    return await authApi.refresh();
  } catch {
    return null;
  }
});

export const logout = createAsyncThunk("auth/logout", async () => {
  try {
    await authApi.logout();
  } catch {
    // The local session is cleared either way.
  }
});

export const refreshUsage = createAsyncThunk<{ user: User; usage: Usage }>("auth/usage", () => usersApi.me());

export const changePlan = createAsyncThunk<{ user: User; usage: Usage }, PlanId, { rejectValue: string }>(
  "auth/changePlan",
  async (plan, { rejectWithValue }) => {
    try {
      return await usersApi.changePlan(plan);
    } catch (error) {
      return rejectWithValue(messageOf(error));
    }
  },
);

function applySession(state: AuthState, session: Session): void {
  state.user = session.user;
  state.usage = session.usage;
  state.accessToken = session.accessToken;
  state.status = "succeeded";
  state.error = null;
}

const authSlice = createSlice({
  name: "auth",
  initialState: authInitialState,
  reducers: {
    tokenRefreshed(state, action: PayloadAction<string>) {
      state.accessToken = action.payload;
    },
    sessionExpired(state) {
      state.user = null;
      state.usage = null;
      state.accessToken = null;
      state.status = "idle";
    },
    clearError(state) {
      state.error = null;
    },
    usageChanged(state, action: PayloadAction<Partial<Usage>>) {
      if (state.usage) state.usage = { ...state.usage, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => applySession(state, action.payload))
      .addCase(login.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? "Sign in failed.";
      })
      .addCase(register.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => applySession(state, action.payload))
      .addCase(register.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? "Sign up failed.";
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.restored = true;
        if (action.payload) applySession(state, action.payload);
        else {
          // No valid cookie: drop the persisted profile so the UI does not claim a session.
          state.user = null;
          state.usage = null;
          state.accessToken = null;
        }
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.usage = null;
        state.accessToken = null;
        state.status = "idle";
      })
      .addCase(refreshUsage.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.usage = action.payload.usage;
      })
      .addCase(changePlan.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.usage = action.payload.usage;
      });
  },
});

export const authActions = authSlice.actions;
export const authReducer = authSlice.reducer;
