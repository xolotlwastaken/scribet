// Home page component

'use client';

import { useAuth } from '@/components/auth/auth-provider';
import { LoadingPage } from '@/components/loading';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.push('/dashboard');
      } else {
        router.push('/auth/login');
      }
    }
  }, [user, loading, router]);

  return <LoadingPage message="Loading Scribet..." />;
}
