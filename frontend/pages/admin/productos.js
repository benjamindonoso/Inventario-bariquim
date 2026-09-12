import { useEffect, useState } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../lib/api';

function ProductForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState(initial || { name: '', barcode: '', stock: 0, minimum_stock: 0 });
  const [error, setError] = useState('');

  async function save() {
    setError('');
    try {
      if (initial?.id) {
        await api.put(`/products/${initial.id}`, form);
      } else {
        await api.post('/products', form);
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-sm space-y-3">
        <h2 className="text-lg font-bold">{initial ? 'Editar producto' : 'Nuevo producto'}</h2>
        {error && <p className="bg-red-100 text-red-700 text-sm p-2 rounded">{error}</p>}
        <input
          className="w-full border rounded-lg px-3 py-2"
          placeholder="Nombre"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          className="w-full border rounded-lg px-3 py-2"
          placeholder="Código de barras"
          value={form.barcode || ''}
          onChange={(e) => setForm({ ...form, barcode: e.target.value })}
        />
        {!initial && (
          <input
            type="number"
            className="w-full border rounded-lg px-3 py-2"
            placeholder="Stock inicial"
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
          />
        )}
        <input
          type="number"
          className="w-full border rounded-lg px-3 py-2"
          placeholder="Stock mínimo"
          value={form.minimum_stock}
          onChange={(e) => setForm({ ...form, minimum_stock: Number(e.target.value) })}
        />
        <div className="flex gap-2 pt-2">
          <button onClick={onCancel} className="flex-1 py-2 bg-gray-200 rounded-lg">
            Cancelar
          </button>
          <button onClick={save} className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-semibold">
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

function Productos() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    const data = await api.get(`/products${search ? `?search=${encodeURIComponent(search)}` : ''}`);
    setProducts(data);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Productos</h1>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium"
        >
          + Nuevo producto
        </button>
      </div>

      <input
        className="border rounded-lg px-3 py-2 mb-4 w-full max-w-sm"
        placeholder="Buscar..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="p-3">Nombre</th>
              <th className="p-3">Código</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Mínimo</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3 text-gray-500">{p.barcode || '—'}</td>
                <td className="p-3">{p.stock}</td>
                <td className="p-3">{p.minimum_stock}</td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => {
                      setEditing(p);
                      setShowForm(true);
                    }}
                    className="text-blue-600 font-medium"
                  >
                    Editar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <ProductForm
          initial={editing}
          onCancel={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            load();
          }}
        />
      )}
    </div>
  );
}

export default function Page() {
  return (
    <ProtectedRoute roles={['admin']}>
      <AdminLayout>
        <Productos />
      </AdminLayout>
    </ProtectedRoute>
  );
}
