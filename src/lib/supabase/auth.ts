// Authentication helper functions and utilities

import { createClientSupabase, createServerSupabase } from './client';
import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';

// Client-side auth helpers
export const useAuthClient = () => {
  const supabase = createClientSupabase();
  
  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    
    return { data, error };
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    return { data, error };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  };

  const resetPassword = async (email: string) => {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset`,
    });
    
    return { data, error };
  };

  const updatePassword = async (password: string) => {
    const { data, error } = await supabase.auth.updateUser({ password });
    return { data, error };
  };

  return {
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
  };
};

// Server-side auth helpers
export const getServerSession = async () => {
  const supabase = await createServerSupabase();
  
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('Error getting session:', error);
      return null;
    }
    
    return session;
  } catch (error) {
    console.error('Error in getServerSession:', error);
    return null;
  }
};

export const getServerUser = async (): Promise<User | null> => {
  const supabase = await createServerSupabase();
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) {
      console.error('Error getting user:', error);
      return null;
    }
    
    return user;
  } catch (error) {
    console.error('Error in getServerUser:', error);
    return null;
  }
};

// Check if user is authenticated and verified
export const requireAuth = async (): Promise<User> => {
  const user = await getServerUser();
  
  if (!user) {
    redirect('/auth/login');
  }
  
  return user;
};

// Check if user email is verified (required for recording)
export const requireVerifiedEmail = async (): Promise<User> => {
  const user = await requireAuth();
  
  if (!user.email_confirmed_at) {
    redirect('/auth/verify-email');
  }
  
  return user;
};

// Utility to check auth status without redirecting
export const checkAuthStatus = async () => {
  const user = await getServerUser();
  
  return {
    isAuthenticated: !!user,
    isEmailVerified: !!user?.email_confirmed_at,
    user,
  };
};

// Auth state types
export interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
}

// Email verification helpers
export const sendVerificationEmail = async () => {
  const supabase = createClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user?.email) {
    throw new Error('No user email found');
  }
  
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: user.email,
  });
  
  return { error };
};
