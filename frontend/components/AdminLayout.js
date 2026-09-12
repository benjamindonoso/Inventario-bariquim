import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';

const links = [
  { href: '/admin', label: 'Inicio' },
  { href: '/admin/productos', label: 'Productos' },
  { href: '/admin/stock-bajo', label: 'Stock bajo' },
  { href: '/admin/movimientos', label: 'Movimientos' },
  { href: '/admin/usuarios', label: 'Usuarios' },
  { href: '/admin/dispositivos', label: 'Dispositivos' },
];

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [lowStockCount, setLowStockCount] = useState(0);

  // Se vuelve a consultar cada vez que se cambia de página del panel, para
  // que el contador se mantenga al día si se acaba de editar un producto.
  useEffect(() => {
    api
      .get('/dashboard/summary')
      .then((data) => setLowStockCount(data.low_stock || 0))
      .catch(() => {});
  }, [router.pathname]);

  return (
    <div className="min-h-screen flex bg-gray-50">
      <aside className="w-56 bg-white border-r hidden sm:flex flex-col">
        <div className="p-4 font-bold text-lg border-b">Inventario</div>
        <nav className="flex-1 p-2 space-y-1">
          {links.map((l) => {
            const active = router.pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium ${
                  active ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span>{l.label}</span>
                {l.href === '/admin/stock-bajo' && lowStockCount > 0 && (
                  <span
                    className={`ml-2 text-xs font-bold px-2 py-0.5 rounded-full ${
                      active ? 'bg-white text-red-600' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {lowStockCount}
                  </span>
                )}
              </Link>
            );
          })}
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
