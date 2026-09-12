import { useEffect, useState } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import AdminLayout from '../../components/AdminLayout';
import { api } from '../../lib/api';

function UserForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState(initial || { name: '', username: '', password: '', role: 'empleado', active: true });
  const [error, setError] = useState('');

  async function save() {
    setError('');
    try {
      if (initial?.id) {
        await api.put(`/users/${initial.id}`, form);
      } else {
        await api.post('/users', form);
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-sm space-y-3">
        <h2 className="text-lg font-bold">{initial ? 'Editar usuario' : 'Nuevo usuario'}</h2>
        {error && <p className="bg-red-100 text-red-700 text-sm p-2 rounded">{error}</p>}
        <input
          className="w-full border rounded-lg px-3 py-2"
          placeholder="Nombre completo"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        {!initial && (
          <input
            className="w-full border rounded-lg px-3 py-2"
            placeholder="Usuario"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
        )}
        <input
          type="password"
          className="w-full border rounded-lg px-3 py-2"
          placeholder={initial ? 'Nueva contraseña (opcional)' : 'Contraseña'}
          value={form.password || ''}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <select
          className="w-full border rounded-lg px-3 py-2"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
        >
          <option value="empleado">Empleado</option>
          <option value="admin">Administrador</option>
        </select>
        {initial && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Usuario activo
          </label>
        )}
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

function Usuarios() {
  const [users, setUsers] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    setUsers(await api.get('/users'));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(u) {
    if (!window.confirm(`¿Eliminar al usuario "${u.name}"? No podrá volver a iniciar sesión, pero su historial de movimientos se conserva.`)) {
      return;
    }
    try {
      await api.del(`/users/${u.id}`);
      load();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Usuarios</h1>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium"
        >
          + Nuevo usuario
        </button>
      </div>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="p-3">Nombre</th>
              <th className="p-3">Usuario</th>
              <th className="p-3">Rol</th>
              <th className="p-3">Estado</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3 font-medium">{u.name}</td>
                <td className="p-3 text-gray-500">{u.username}</td>
                <td className="p-3 capitalize">{u.role}</td>
                <td className="p-3">{u.active ? 'Activo' : 'Inactivo'}</td>
                <td className="p-3 text-right whitespace-nowrap">
                  <button
                    onClick={() => {
                      setEditing(u);
                      setShowForm(true);
                    }}
                    className="text-blue-600 font-medium"
                  >
                    Editar
                  </button>
                  <button onClick={() => handleDelete(u)} className="text-red-600 font-medium ml-3">
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <UserForm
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
        <Usuarios />
      </AdminLayout>
    </ProtectedRoute>
  );
}
