import { useEffect, useRef, useState } from 'react';
import ProtectedRoute from '../components/ProtectedRoute';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';

function ScannerModal({ onDetected, onClose }) {
  const startedRef = useRef(false);

  useEffect(() => {
    let html5QrCode;
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (startedRef.current) return;
      startedRef.current = true;
      html5QrCode = new Html5Qrcode('scanner-region');
      html5QrCode
        .start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: 250 },
          (decodedText) => {
            onDetected(decodedText);
            html5QrCode.stop().catch(() => {});
          },
          () => {}
        )
        .catch((err) => console.error('No se pudo iniciar la cámara', err));
    });
    return () => {
      if (html5QrCode) html5QrCode.stop().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-4 w-full max-w-sm">
        <div id="scanner-region" className="w-full" />
        <button onClick={onClose} className="mt-4 w-full py-2 bg-gray-200 rounded-lg">
          Cancelar
        </button>
      </div>
    </div>
  );
}

function MovementModal({ product, onClose, onDone }) {
  const [type, setType] = useState('salida');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const currentStock = Number(product.stock);
  const qtyNum = Number(quantity || 0);
  const projected = type === 'salida' ? currentStock - qtyNum : currentStock + qtyNum;

  async function confirm() {
    setError('');
    if (!quantity || Number(quantity) <= 0) return setError('La cantidad debe ser mayor a 0');
    setLoading(true);
    try {
      await api.post('/movements', { product_id: product.id, type, quantity: Number(quantity) });
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-sm">
        <h2 className="text-lg font-bold mb-1">
          {product.name}
          {product.variant && product.variant !== 'Entera' && (
            <span className="ml-2 text-sm font-medium text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full align-middle">
              {product.variant}
            </span>
          )}
        </h2>
        <p className="text-gray-500 mb-4">Stock actual: {currentStock.toFixed(2)} kg</p>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setType('salida')}
            className={`flex-1 py-2 rounded-lg font-medium ${type === 'salida' ? 'bg-red-600 text-white' : 'bg-gray-100'}`}
          >
            Venta (Salida)
          </button>
          <button
            onClick={() => setType('entrada')}
            className={`flex-1 py-2 rounded-lg font-medium ${type === 'entrada' ? 'bg-green-600 text-white' : 'bg-gray-100'}`}
          >
            Compra (Entrada)
          </button>
        </div>

        <label className="block text-sm font-medium text-gray-600 mb-1 text-center">Cantidad (kg)</label>
        <div className="flex items-center justify-center gap-4 mb-4">
          <button
            className="w-10 h-10 bg-gray-200 rounded-full text-xl"
            onClick={() => setQuantity((q) => Math.max(0.01, Math.round((Number(q || 0) - 1) * 100) / 100))}
          >
            −
          </button>
          <input
            type="number"
            step="0.01"
            min="0.01"
            className="w-24 text-center border rounded-lg py-2"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
          <button
            className="w-10 h-10 bg-gray-200 rounded-full text-xl"
            onClick={() => setQuantity((q) => Math.round((Number(q || 0) + 1) * 100) / 100)}
          >
            +
          </button>
        </div>

        <p className="text-center text-gray-600 mb-4">
          Stock después: <span className="font-semibold">{projected.toFixed(2)} kg</span>
        </p>

        {error && <p className="bg-red-100 text-red-700 text-sm p-2 rounded mb-3">{error}</p>}

        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-2 bg-gray-200 rounded-lg">
            Cancelar
          </button>
          <button
            onClick={confirm}
            disabled={loading}
            className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-semibold disabled:opacity-50"
          >
            {loading ? 'Guardando...' : 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EmpleadoPage() {
  const { user, logout } = useAuth();
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');

  async function loadProducts(q) {
    try {
      const data = await api.get(`/products${q ? `?search=${encodeURIComponent(q)}` : ''}`);
      setProducts(data);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadProducts('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => loadProducts(search), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  async function handleScan(code) {
    setScanning(false);
    try {
      const product = await api.get(`/products/barcode/${code}`);
      setSelected(product);
    } catch (err) {
      setMessage('Producto no encontrado para ese código');
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="font-bold text-lg">Inventario</h1>
          <p className="text-sm text-gray-500">{user?.name}</p>
        </div>
        <button onClick={logout} className="text-sm text-red-600 font-medium">
          Salir
        </button>
      </header>

      <div className="p-4">
        <div className="flex gap-2 mb-4">
          <input
            className="flex-1 border rounded-lg px-3 py-3"
            placeholder="Buscar por nombre..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button onClick={() => setScanning(true)} className="bg-blue-600 text-white px-4 rounded-lg font-medium">
            Escanear
          </button>
        </div>

        {message && <p className="text-sm text-red-600 mb-2">{message}</p>}

        <div className="space-y-3">
          {products.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelected(p)}
              className="w-full text-left bg-white rounded-xl shadow p-4 flex justify-between items-center"
            >
              <div>
                <p className="font-semibold">
                  {p.name}
                  {p.variant && p.variant !== 'Entera' && (
                    <span className="ml-2 text-xs font-medium text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full align-middle">
                      {p.variant}
                    </span>
                  )}
                </p>
                <p className="text-sm text-gray-500">Stock: {Number(p.stock).toFixed(2)} kg</p>
              </div>
              <span
                className={`text-xs px-2 py-1 rounded-full ${
                  Number(p.stock) <= Number(p.minimum_stock) ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                }`}
              >
                {Number(p.stock) <= Number(p.minimum_stock) ? 'Stock bajo' : 'OK'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {scanning && <ScannerModal onDetected={handleScan} onClose={() => setScanning(false)} />}
      {selected && (
        <MovementModal
          product={selected}
          onClose={() => setSelected(null)}
          onDone={() => {
            setSelected(null);
            loadProducts(search);
          }}
        />
      )}
    </div>
  );
}

export default function Page() {
  return (
    <ProtectedRoute roles={['empleado', 'admin']}>
      <EmpleadoPage />
    </ProtectedRoute>
  );
}
