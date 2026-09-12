import { useEffect, useState } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../lib/api';

function Movimientos() {
  const [movements, setMovements] = useState([]);

  useEffect(() => {
    api.get('/movements?limit=200').then(setMovements).catch(console.error);
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Historial de movimientos</h1>
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="p-3">Fecha</th>
              <th className="p-3">Usuario</th>
              <th className="p-3">Producto</th>
              <th className="p-3">Tipo</th>
              <th className="p-3">Cantidad (kg)</th>
              <th className="p-3">Stock antes (kg)</th>
              <th className="p-3">Stock después (kg)</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {movements.map((m) => (
              <tr key={m.id}>
                <td className="p-3 text-gray-500">{new Date(m.created_at).toLocaleString('es-CL')}</td>
                <td className="p-3">{m.user_name}</td>
                <td className="p-3">{m.product_name}</td>
                <td className="p-3 capitalize">{m.type}</td>
                <td className="p-3">{Number(m.quantity).toFixed(2)}</td>
                <td className="p-3">{Number(m.stock_before).toFixed(2)}</td>
                <td className="p-3">{Number(m.stock_after).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {movements.length === 0 && <p className="p-4 text-gray-400 text-sm">Sin movimientos aún</p>}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <ProtectedRoute roles={['admin']}>
      <AdminLayout>
        <Movimientos />
      </AdminLayout>
    </ProtectedRoute>
  );
}
