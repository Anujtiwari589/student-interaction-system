
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    error: null
};

const authSlice = createSlice({
    name: "auth",
    initialState,

    reducers: {
        setCredentials: (state, action) => {
            state.user = action.payload.user;
            state.token = action.payload.token;
            state.isAuthenticated = true;
            state.error = null;
        },

        setUser: (state, action) => {
            state.user = action.payload;
            state.isAuthenticated = Boolean(state.token);
        },

        logout: (state) => {
            state.user = null;
            state.token = null;
            state.isAuthenticated = false;
            state.isLoading = false;
            state.error = null;
        },

        setAuthLoading: (state, action) => {
            state.isLoading = action.payload;
        },

        setAuthError: (state, action) => {
            state.error = action.payload;
        }
    }
});

export const {
    setCredentials,
    setUser,
    logout,
    setAuthLoading,
    setAuthError
} = authSlice.actions;

export default authSlice.reducer;
