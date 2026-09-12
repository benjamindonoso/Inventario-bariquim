import { useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '../../components/ProtectedRoute';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../lib/api';

function StockBajo() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/products/low-stock');
      setProducts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Stock bajo</h1>
      <p className="text-gray-500 mb-6">
        Productos activos cuyo stock actual está en el mínimo definido o por debajo, ordenados del
        más crítico al menos crítico.
      </p>

      {error && <p className="bg-red-100 text-red-700 text-sm p-2 rounded mb-4">{error}</p>}
      {loading && <p className="text-gray-400">Cargando...</p>}

      {!loading && !error && products.length === 0 && (
        <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-6 text-center">
          No hay productos con stock bajo por ahora. 🎉
        </div>
      )}

      {!loading && products.length > 0 && (
        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="p-3">Nombre</th>
                <th className="p-3">Variante</th>
                <th className="p-3">Código</th>
                <th className="p-3">Stock actual (kg)</th>
                <th className="p-3">Mínimo (kg)</th>
                <th className="p-3">Faltante (kg)</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {products.map((p) => {
                const deficit = Number(p.minimum_stock) - Number(p.stock);
                return (
                  <tr key={p.id}>
                    <td className="p-3 font-medium">{p.name}</td>
                    <td className="p-3 text-gray-500">{p.variant || 'Entera'}</td>
                    <td className="p-3 text-gray-500">{p.barcode || '—'}</td>
                    <td className="p-3 text-red-600 font-semibold">{Number(p.stock).toFixed(2)}</td>
                    <td className="p-3">{Number(p.minimum_stock).toFixed(2)}</td>
                    <td className="p-3 text-red-600">{(deficit > 0 ? deficit : 0).toFixed(2)}</td>
                    <td className="p-3 text-right">
                      <Link
                        href={`/admin/productos?q=${encodeURIComponent(p.name)}`}
                        className="text-blue-600 font-medium"
                      >
                        Ver / Editar
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <ProtectedRoute roles={['admin']}>
      <AdminLayout>
        <StockBajo />
      </AdminLayout>
    </ProtectedRoute>
  );
}
