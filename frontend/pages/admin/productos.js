import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../lib/api';

const VARIANT_OPTIONS = ['Entera', 'Polvo', 'Trozada', 'Cápsulas', 'Extracto'];

function ProductForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState(
    initial || { name: '', barcode: '', stock: 0, minimum_stock: 0, variant: 'Entera' }
  );
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [customVariant, setCustomVariant] = useState(
    Boolean(initial?.variant) && !VARIANT_OPTIONS.includes(initial.variant)
  );

  // Aviso en vivo de posible duplicado mientras el admin escribe el nombre,
  // para evitar crear "Hercampuri" dos veces por error (ej. con distinta
  // mayúscula/minúscula). El backend igual lo bloquea al guardar; esto es
  // solo para avisar antes.
  useEffect(() => {
    const name = (form.name || '').trim();
    if (name.length < 3) {
      setWarning('');
      return undefined;
    }
    const normalize = (s) => (s || '').toLowerCase().trim().replace(/\s+/g, ' ');
    const t = setTimeout(async () => {
      try {
        const results = await api.get(`/products?search=${encodeURIComponent(name)}`);
        const sameNameAndVariant = results.find(
          (p) =>
            p.id !== initial?.id &&
            normalize(p.name) === normalize(name) &&
            normalize(p.variant || 'Entera') === normalize(form.variant || 'Entera')
        );
        const sameNameOtherVariant = results.find(
          (p) => p.id !== initial?.id && normalize(p.name) === normalize(name)
        );
        if (sameNameAndVariant) {
          setWarning(
            `Ya existe "${sameNameAndVariant.name}" (${sameNameAndVariant.variant}) — al guardar se bloqueará como duplicado.`
          );
        } else if (sameNameOtherVariant) {
          setWarning(
            `Ya existe "${sameNameOtherVariant.name}" con la variante "${sameNameOtherVariant.variant}". Si es el mismo producto en otra presentación, está bien crear uno nuevo.`
          );
        } else {
          setWarning('');
        }
      } catch {
        // Si falla la verificación no bloqueamos el formulario, el backend igual protege al guardar.
      }
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.name, form.variant]);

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
        {!error && warning && <p className="bg-amber-100 text-amber-800 text-sm p-2 rounded">{warning}</p>}

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Nombre</label>
          <input
            className="w-full border rounded-lg px-3 py-2"
            placeholder="Ej: Harina 1kg"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Variante / presentación</label>
          <select
            className="w-full border rounded-lg px-3 py-2"
            value={customVariant ? 'Otro' : form.variant || 'Entera'}
            onChange={(e) => {
              if (e.target.value === 'Otro') {
                setCustomVariant(true);
                setForm({ ...form, variant: '' });
              } else {
                setCustomVariant(false);
                setForm({ ...form, variant: e.target.value });
              }
            }}
          >
            {VARIANT_OPTIONS.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
            <option value="Otro">Otro...</option>
          </select>
          {customVariant && (
            <input
              className="w-full border rounded-lg px-3 py-2 mt-2"
              placeholder="Ej: Cápsulas 500mg"
              value={form.variant}
              onChange={(e) => setForm({ ...form, variant: e.target.value })}
            />
          )}
          <p className="text-xs text-gray-400 mt-1">
            Un mismo producto en distintas presentaciones (ej: hierba entera y polvo) se guarda como
            productos separados usando este campo, cada uno con su propio stock y código de barras.
          </p>
        </div>

        {initial ? (
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Código de barras</label>
            <input
              className="w-full border rounded-lg px-3 py-2"
              placeholder="Código interno o real"
              value={form.barcode || ''}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
            />
            <p className="text-xs text-gray-400 mt-1">
              Puedes reemplazar el código interno por el código de barras real del producto.
            </p>
          </div>
        ) : (
          <p className="text-xs text-gray-400">
            El código de barras se genera automáticamente. Si ya tienen etiquetas con código real,
            pueden cargarlo después desde &quot;Editar&quot;.
          </p>
        )}

        {!initial && (
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Stock inicial (kg)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              className="w-full border rounded-lg px-3 py-2"
              placeholder="Ej: 25.5"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">Stock mínimo (kg)</label>
          <p className="text-xs text-gray-400 mb-1">
            Debajo de esta cantidad, el producto se marca como &quot;Stock bajo&quot;.
          </p>
          <input
            type="number"
            step="0.01"
            min="0"
            className="w-full border rounded-lg px-3 py-2"
            placeholder="Ej: 5"
            value={form.minimum_stock}
            onChange={(e) => setForm({ ...form, minimum_stock: e.target.value })}
          />
        </div>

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
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    const data = await api.get(`/products${search ? `?search=${encodeURIComponent(search)}` : ''}`);
    setProducts(data);
  }

  // Si se llega desde "Stock bajo" con /admin/productos?q=Nombre, precarga la búsqueda.
  useEffect(() => {
    if (router.isReady && router.query.q) {
      setSearch(String(router.query.q));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  async function handleDelete(p) {
    const label = p.variant && p.variant !== 'Entera' ? `${p.name} (${p.variant})` : p.name;
    if (!window.confirm(`¿Eliminar "${label}"? Dejará de aparecer en las listas, pero su historial de movimientos se conserva.`)) {
      return;
    }
    try {
      await api.del(`/products/${p.id}`);
      load();
    } catch (err) {
      alert(err.message);
    }
  }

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
              <th className="p-3">Variante</th>
              <th className="p-3">Código</th>
              <th className="p-3">Stock (kg)</th>
              <th className="p-3">Mínimo (kg)</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3 text-gray-500">{p.variant || 'Entera'}</td>
                <td className="p-3 text-gray-500">{p.barcode || '—'}</td>
                <td className="p-3">{p.stock}</td>
                <td className="p-3">{p.minimum_stock}</td>
                <td className="p-3 text-right whitespace-nowrap">
                  <button
                    onClick={() => {
                      setEditing(p);
                      setShowForm(true);
                    }}
                    className="text-blue-600 font-medium"
                  >
                    Editar
                  </button>
                  <button onClick={() => handleDelete(p)} className="text-red-600 font-medium ml-3">
                    Eliminar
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
