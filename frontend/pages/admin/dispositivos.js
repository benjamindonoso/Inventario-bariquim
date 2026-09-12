import { useEffect, useState } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../lib/api';

function Dispositivos() {
  const [devices, setDevices] = useState([]);

  async function load() {
    setDevices(await api.get('/devices'));
  }

  useEffect(() => {
    load();
  }, []);

  async function toggle(d) {
    await api.put(`/devices/${d.id}/authorize`, { authorized: !d.authorized });
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dispositivos</h1>
      <p className="text-gray-500 text-sm mb-4">
        Un celular nuevo queda pendiente hasta que lo autorices aquí. Esto evita que cualquier
        equipo pueda operar el inventario.
      </p>
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="p-3">Usuario</th>
              <th className="p-3">Dispositivo</th>
              <th className="p-3">Estado</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {devices.map((d) => (
              <tr key={d.id}>
                <td className="p-3">{d.user_name}</td>
                <td className="p-3 text-gray-500">{d.device_name}</td>
                <td className="p-3">
                  {d.authorized ? (
                    <span className="text-green-600 font-medium">Autorizado</span>
                  ) : (
                    <span className="text-red-600 font-medium">Pendiente</span>
                  )}
                </td>
                <td className="p-3 text-right">
                  <button onClick={() => toggle(d)} className="text-blue-600 font-medium">
                    {d.authorized ? 'Revocar' : 'Autorizar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {devices.length === 0 && <p className="p-4 text-gray-400 text-sm">Sin dispositivos registrados</p>}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <ProtectedRoute roles={['admin']}>
      <AdminLayout>
        <Dispositivos />
      </AdminLayout>
    </ProtectedRoute>
  );
}
