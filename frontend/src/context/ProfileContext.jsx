import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api from '../api/axios.js';
import { useAuth } from './AuthContext.jsx';

const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (!user) return;
    setProfileLoading(true);
    try {
      const { data } = await api.get('/profile');
      setProfile(data.profile);
    } catch (err) {
      console.error('[ProfileContext] fetch error:', err.message);
    } finally {
      setProfileLoading(false);
    }
  }, [user]);

  const saveProfile = useCallback(async (profileData) => {
    try {
      const { data } = await api.put('/profile', profileData);
      setProfile(data.profile);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to save profile.';
      return { success: false, message };
    }
  }, []);

  useEffect(() => {
    if (user) fetchProfile();
    else setProfile(null);
  }, [user, fetchProfile]);

  return (
    <ProfileContext.Provider value={{ profile, profileLoading, fetchProfile, saveProfile }}>
      {children}
    </ProfileContext.Provider>
  );
}

export const useProfile = () => useContext(ProfileContext);
