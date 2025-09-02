// Authentication guard component

'use client';

import { useAuth } from './auth-provider';
import { LoadingPage } from '@/components/loading';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

interface AuthGuardProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
}

export function AuthGuard({ 
  children, 
  requireAuth = true, 
  redirectTo = '/auth/login' 
}: AuthGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (requireAuth && !user) {
        router.push(redirectTo);
      } else if (!requireAuth && user) {
        router.push('/dashboard');
      }
    }
  }, [user, loading, requireAuth, redirectTo, router]);

  if (loading) {
    return <LoadingPage message="Checking authentication..." />;
  }

  // If auth is required but user is not authenticated, show loading
  // (will redirect via useEffect)
  if (requireAuth && !user) {
    return <LoadingPage message="Redirecting to login..." />;
  }

  // If auth is not required but user is authenticated, show loading
  // (will redirect via useEffect)
  if (!requireAuth && user) {
    return <LoadingPage message="Redirecting to dashboard..." />;
  }

  return <>{children}</>;
}

// Higher-order component for pages that require authentication
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  options?: { redirectTo?: string }
) {
  return function AuthenticatedComponent(props: P) {
    return (
      <AuthGuard requireAuth={true} redirectTo={options?.redirectTo}>
        <Component {...props} />
      </AuthGuard>
    );
  };
}

// Higher-order component for pages that should redirect authenticated users
export function withoutAuth<P extends object>(
  Component: React.ComponentType<P>,
  options?: { redirectTo?: string }
) {
  return function UnauthenticatedComponent(props: P) {
    return (
      <AuthGuard requireAuth={false} redirectTo={options?.redirectTo || '/dashboard'}>
        <Component {...props} />
      </AuthGuard>
    );
  };
}
