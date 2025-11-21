import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { authApi } from '../services/api';

interface User {
    userId: number;
    username: string;
    email: string;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    login: (usernameOrEmail: string, password: string) => Promise<void>;
    register: (username: string, email: string, password: string) => Promise<void>;
    logout: () => void;
    isAuthenticated: boolean;
    isLoading: boolean;
    refreshAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Load token from localStorage on mount
    useEffect(() => {
        const loadAuth = async () => {
            const savedToken = localStorage.getItem('token');
            const savedRefreshToken = localStorage.getItem('refreshToken');

            if (savedToken) {
                try {
                    // Verify token by fetching current user
                    const response = await authApi.getCurrentUser(savedToken);
                    setToken(savedToken);
                    setUser({
                        userId: response.userId,
                        username: response.username,
                        email: response.email,
                    });
                } catch (error) {
                    // Token invalid, try to refresh
                    if (savedRefreshToken) {
                        try {
                            const newToken = await refreshAccessToken();
                            if (newToken) {
                                const response = await authApi.getCurrentUser(newToken);
                                setToken(newToken);
                                setUser({
                                    userId: response.userId,
                                    username: response.username,
                                    email: response.email,
                                });
                            } else {
                                clearAuth();
                            }
                        } catch {
                            clearAuth();
                        }
                    } else {
                        clearAuth();
                    }
                }
            }
            setIsLoading(false);
        };

        loadAuth();
    }, []);

    const clearAuth = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        setToken(null);
        setUser(null);
    };

    const refreshAccessToken = async (): Promise<string | null> => {
        const savedRefreshToken = localStorage.getItem('refreshToken');
        if (!savedRefreshToken) return null;

        try {
            const response = await authApi.refreshToken(savedRefreshToken);
            const newToken = response.accessToken;
            setToken(newToken);
            localStorage.setItem('token', newToken);
            return newToken;
        } catch (error) {
            clearAuth();
            return null;
        }
    };

    const login = async (usernameOrEmail: string, password: string) => {
        try {
            const response = await authApi.login(usernameOrEmail, password);
            setToken(response.token);
            setUser({
                userId: response.userId,
                username: response.username,
                email: response.email,
            });
            localStorage.setItem('token', response.token);
            if (response.refreshToken) {
                localStorage.setItem('refreshToken', response.refreshToken);
            }
        } catch (error: any) {
            throw new Error(error.response?.data?.error || 'Login failed');
        }
    };

    const register = async (username: string, email: string, password: string) => {
        try {
            const response = await authApi.register(username, email, password);
            setToken(response.token);
            setUser({
                userId: response.userId,
                username: response.username,
                email: response.email,
            });
            localStorage.setItem('token', response.token);
            if (response.refreshToken) {
                localStorage.setItem('refreshToken', response.refreshToken);
            }
        } catch (error: any) {
            throw new Error(error.response?.data?.error || 'Registration failed');
        }
    };

    const logout = () => {
        clearAuth();
    };

    const value: AuthContextType = {
        user,
        token,
        login,
        register,
        logout,
        isAuthenticated: !!token && !!user,
        isLoading,
        refreshAccessToken,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
