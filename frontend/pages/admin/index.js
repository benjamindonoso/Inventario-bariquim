import { useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '../../components/ProtectedRoute';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../lib/api';

function LowStockAlert({ products }) {
  if (products.length === 0) return null;
  const preview = products.slice(0, 5);

  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-8">
      <div className="flex items-center justify-between mb-2">
        <p className="font-semibold text-red-700">
          ⚠️ {products.length} producto{products.length === 1 ? '' : 's'} con stock bajo
        </p>
        <Link href="/admin/stock-bajo" className="text-sm text-red-700 font-medium underline whitespace-nowrap">
          Ver todos
        </Link>
      </div>
      <ul className="text-sm text-red-700 space-y-1">
        {preview.map((p) => (
          <li key={p.id}>
            {p.name}
            {p.variant && p.variant !== 'Entera' ? ` (${p.variant})` : ''} — {Number(p.stock).toFixed(2)} kg
            (mínimo {Number(p.minimum_stock).toFixed(2)} kg)
          </li>
        ))}
      </ul>
      {products.length > preview.length && (
        <p className="text-xs text-red-600 mt-2">y {products.length - preview.length} más...</p>
      )}
    </div>
  );
}

function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [lowStock, setLowStock] = useState([]);

  useEffect(() => {
    api.get('/dashboard/summary').then(setSummary).catch(console.error);
    api.get('/products/low-stock').then(setLowStock).catch(console.error);
  }, []);

  if (!summary) return <p>Cargando...</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Resumen</h1>

      <LowStockAlert products={lowStock} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow p-6">
          <p className="text-gray-500 text-sm">Productos</p>
          <p className="text-3xl font-bold">{summary.total_products}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-6">
          <p className="text-gray-500 text-sm">Stock total (kg)</p>
          <p className="text-3xl font-bold">{Number(summary.total_stock).toFixed(2)}</p>
        </div>
        <Link href="/admin/stock-bajo" className="bg-white rounded-xl shadow p-6 hover:shadow-md transition">
          <p className="text-gray-500 text-sm">Stock bajo</p>
          <p className="text-3xl font-bold text-red-600">{summary.low_stock}</p>
        </Link>
      </div>

      <h2 className="text-lg font-semibold mb-3">Movimientos recientes</h2>
      <div className="bg-white rounded-xl shadow divide-y">
        {summary.recent_movements.map((m) => (
          <div key={m.id} className="p-4 flex justify-between text-sm">
            <span>{m.user_name} — {m.product_name}</span>
            <span className={m.type === 'salida' ? 'text-red-600' : 'text-green-600'}>
              {m.type === 'salida' ? '-' : '+'}{Number(m.quantity).toFixed(2)} kg
            </span>
          </div>
        ))}
        {summary.recent_movements.length === 0 && (
          <p className="p-4 text-gray-400 text-sm">Sin movimientos aún</p>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <ProtectedRoute roles={['admin']}>
      <AdminLayout>
        <Dashboard />
      </AdminLayout>
    </ProtectedRoute>
  );
}
