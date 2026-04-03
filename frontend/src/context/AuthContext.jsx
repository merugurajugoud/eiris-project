import React, { createContext, useContext, useState, useCallback } from 'react';
import api from '../api/axios.js';

const AuthContext = createContext(null);

function getStoredUser() {
  try {
    const raw = localStorage.getItem('eiris_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem('eiris_user');
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [loading, setLoading] = useState(false);

  const persistAuth = (token, userData) => {
    localStorage.setItem('eiris_token', token);
    localStorage.setItem('eiris_user', JSON.stringify(userData));
    setUser(userData);
  };

  const login = useCallback(async (email, password) => {
    setLoading(true);
    console.log('[AuthContext] login() called for:', email);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      persistAuth(data.token, data.user);
      console.log('[AuthContext] login() success — user:', data.user.email);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed. Please try again.';
      console.warn('[AuthContext] login() error:', message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (name, email, password) => {
    setLoading(true);
    console.log('[AuthContext] register() called for:', email);
    try {
      const { data } = await api.post('/auth/signup', { name, email, password });
      persistAuth(data.token, data.user);
      console.log('[AuthContext] register() success — user:', data.user.email);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed. Please try again.';
      console.warn('[AuthContext] register() error:', message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('eiris_token');
    localStorage.removeItem('eiris_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
