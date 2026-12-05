"use client";

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { loadAuthService, loadMigrationService } from '@/lib/supabase/lazy';
import { analyticsService } from '@/lib/analytics/analytics.service';

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLocalStorageData, setHasLocalStorageData] = useState(false);
  const profileLoadSequence = useRef(0);

  useEffect(() => {
    let active = true;
    let subscription = null;
    void loadMigrationService().then((migrationService) => {
      if (active) setHasLocalStorageData(migrationService.hasLocalStorageData());
    }).catch(() => {});

    const loadProfile = async (authService, userId, sequence) => {
      try {
        const userProfile = await authService.getUserProfile(userId);
        if (active && profileLoadSequence.current === sequence) {
          setProfile(userProfile);
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
        if (active && profileLoadSequence.current === sequence) {
          setProfile(null);
          if (error.code === 'SESSION_EXPIRED') setUser(null);
        }
      }
    };

    const initAuth = async (authService) => {
      const initialSequence = profileLoadSequence.current;
      try {
        const currentUser = await authService.getCurrentUser();
        if (!active || profileLoadSequence.current !== initialSequence) return;
        setUser(currentUser);

        if (currentUser) {
          setProfile(null);
          const sequence = ++profileLoadSequence.current;
          await loadProfile(authService, currentUser.id, sequence);
        } else {
          setProfile(null);
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        if (active) {
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    const handleAuthChange = (authService) => (event, session) => {
      const nextUser = session?.user || null;

      if (event === 'INITIAL_SESSION') {
        setUser(nextUser);
        if (!nextUser) setProfile(null);
        setIsLoading(false);
        return;
      }

      if (event === 'TOKEN_REFRESHED') {
        setUser(nextUser);
        if (!nextUser) {
          profileLoadSequence.current += 1;
          setProfile(null);
        }
        setIsLoading(false);
        return;
      }

      const sequence = ++profileLoadSequence.current;
      setUser(nextUser);
      setProfile(null);
      setIsLoading(false);

      if (nextUser) {
        window.setTimeout(() => loadProfile(authService, nextUser.id, sequence), 0);
      }
    };

    loadAuthService().then((authService) => {
      if (!active) return;
      void initAuth(authService);
      subscription = authService.onAuthStateChange(handleAuthChange(authService)).data.subscription;
    }).catch((error) => {
      console.error('Auth initialization error:', error);
      if (active) setIsLoading(false);
    });

    return () => {
      active = false;
      profileLoadSequence.current += 1;
      subscription?.unsubscribe();
    };
  }, []);

  const signInWithGoogle = async (options) => {
    const authService = await loadAuthService();
    await authService.signInWithGoogle(options);
  };

  const signOut = async () => {
    const userId = user?.id;
    const authService = await loadAuthService();
    await authService.signOut();
    setUser(null);
    setProfile(null);
    if (userId) {
      await analyticsService.trackUserLogout(userId);
    }
  };

  const applyProfileUpdate = (nextProfile) => {
    if (nextProfile) setProfile(nextProfile);
  };

  const migrateLocalStorage = async () => {
    if (!user) return;

    const migrationService = await loadMigrationService();
    const data = migrationService.extractLocalStorageData();
    const result = await migrationService.migrateToSupabase(user.id, data);

    if (result.success) {
      migrationService.clearLocalStorage(result.failedDatasets);
      setHasLocalStorageData(false);
    } else {
      migrationService.clearLocalStorage(result.failedDatasets);
      setHasLocalStorageData(migrationService.hasLocalStorageData());
      console.error('Migration completed with failures. Local data retained:',
        result.failedDatasets.join(', '), result.errors);
    }
    return result;
  };

  const value = {
    user,
    profile,
    isLoading,
    isGuest: profile?.is_guest || false,
    signInWithGoogle,
    signOut,
    applyProfileUpdate,
    migrateLocalStorage,
    hasLocalStorageData,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
