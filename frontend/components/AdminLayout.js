import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../lib/auth';

const links = [
  { href: '/admin', label: 'Inicio' },
  { href: '/admin/productos', label: 'Productos' },
  { href: '/admin/movimientos', label: 'Movimientos' },
  { href: '/admin/usuarios', label: 'Usuarios' },
  { href: '/admin/dispositivos', label: 'Dispositivos' },
];

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const router = useRouter();

  return (
    <div className="min-h-screen flex bg-gray-50">
      <aside className="w-56 bg-white border-r hidden sm:flex flex-col">
        <div className="p-4 font-bold text-lg border-b">Inventario</div>
        <nav className="flex-1 p-2 space-y-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                router.pathname === l.href ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t">
          <p className="text-sm text-gray-500 mb-2">{user?.name}</p>
          <button onClick={logout} className="text-sm text-red-600 font-medium">
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="flex-1 p-6 overflow-auto">{children}</main>
    </div>
  );
}
