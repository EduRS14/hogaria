import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface AuthContextValue {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  fullName: string;
  whatsapp: string;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isAdmin: false,
  loading: true,
  fullName: '',
  whatsapp: '',
  signOut: async () => {},
  refreshAuth: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkAdminRole = useCallback(async (currentUser: User | null) => {
    if (!currentUser || !isSupabaseConfigured) {
      setIsAdmin(false);
      return;
    }
    try {
      const { data } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', currentUser.id)
        .maybeSingle();
      setIsAdmin(Boolean(data));
    } catch {
      setIsAdmin(false);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setUser(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    try {
      const { data } = await supabase.auth.getSession();
      const currentUser = data.session?.user ?? null;
      setUser(currentUser);
      await checkAdminRole(currentUser);
    } finally {
      setLoading(false);
    }
  }, [checkAdminRole]);

  useEffect(() => {
    refreshAuth();
    if (!isSupabaseConfigured) return;

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      checkAdminRole(nextUser);
      setLoading(false);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [refreshAuth, checkAdminRole]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
  }, []);

  const meta = (user?.user_metadata || {}) as { full_name?: string; whatsapp?: string };
  const fullName = meta.full_name || user?.email?.split('@')[0] || '';
  const whatsapp = meta.whatsapp || '';

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        loading,
        fullName,
        whatsapp,
        signOut,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
