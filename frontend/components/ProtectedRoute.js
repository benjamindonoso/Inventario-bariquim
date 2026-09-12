import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../lib/auth';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
    } else if (roles && !roles.includes(user.role)) {
      router.replace('/');
    }
  }, [user, loading]);

  if (loading || !user) return <div className="p-6 text-center text-gray-500">Cargando...</div>;
  if (roles && !roles.includes(user.role)) return null;
  return children;
}
