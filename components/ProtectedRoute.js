"use client"
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';

export default function ProtectedRoute({ children }) {
  const { session, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    console.log('🔄 ProtectedRoute: Checking auth state');
    console.log('📝 ProtectedRoute: Loading state:', loading);
    console.log('📝 ProtectedRoute: Session status:', session ? 'Authenticated' : 'Not authenticated');
    
    if (!loading && !session) {
      console.log('⚠️ ProtectedRoute: No session found, redirecting to login');
      router.replace('/login');
    } else {
      console.log('✅ ProtectedRoute: Auth check passed');
    }
  }, [session, loading, router]);

  if (loading) {
    console.log('⏳ ProtectedRoute: Still loading auth state');
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-pink"></div>
      </div>
    );
  }

  if (!session) {
    console.log('❌ ProtectedRoute: No session, rendering nothing');
    return null;
  }

  console.log('✅ ProtectedRoute: Rendering protected content');
  return <>{children}</>;
} 