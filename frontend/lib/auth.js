import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { api } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    if (stored) setUser(JSON.parse(stored));
    setLoading(false);
  }, []);

  async function login(username, password) {
    let deviceName = null;
    if (typeof window !== 'undefined') {
      deviceName = localStorage.getItem('device_name');
      if (!deviceName) {
        deviceName = `${navigator.platform || 'dispositivo'}-${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem('device_name', deviceName);
      }
    }
    const data = await api.post('/auth/login', { username, password, device_name: deviceName });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    router.push('/login');
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
