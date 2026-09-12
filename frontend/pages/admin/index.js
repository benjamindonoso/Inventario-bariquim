import { useEffect, useState } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../lib/api';

function Dashboard() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    api.get('/dashboard/summary').then(setSummary).catch(console.error);
  }, []);

  if (!summary) return <p>Cargando...</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Resumen</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow p-6">
          <p className="text-gray-500 text-sm">Productos</p>
          <p className="text-3xl font-bold">{summary.total_products}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-6">
          <p className="text-gray-500 text-sm">Stock total (kg)</p>
          <p className="text-3xl font-bold">{Number(summary.total_stock).toFixed(2)}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-6">
          <p className="text-gray-500 text-sm">Stock bajo</p>
          <p className="text-3xl font-bold text-red-600">{summary.low_stock}</p>
        </div>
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
