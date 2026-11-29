import { useState } from 'react';
import Cabecera from './Cabecera.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useCarga from '../../hooks/useCarga.js';
import { mensajeDeError } from '../../services/api.js';
import { listarUsuarios, actualizarUsuario, eliminarUsuario } from '../../services/usuariosService.js';

/* Gestión de cuentas reales: cambiar rol y eliminar (el admin principal y tu propia cuenta están protegidos). */
export default function Usuarios({ onVolver }) {
  const { usuario: yo } = useAuth();
  const { datos: usuarios, cargando, error, recargar } = useCarga(listarUsuarios);
  const [aviso, setAviso] = useState('');
  const [errorAccion, setErrorAccion] = useState('');

  const ejecutar = async (accion, mensaje) => {
    try {
      setErrorAccion('');
      await accion();
      setAviso(mensaje);
      recargar();
    } catch (e) {
      setAviso('');
      setErrorAccion(mensajeDeError(e));
    }
  };
  const cambiarRol = (u, rol) => ejecutar(() => actualizarUsuario(u, { rol }), `${u.nombre} ahora es ${rol}.`);
  const borrar = (u) => {
    if (!window.confirm(`¿Eliminar la cuenta de ${u.nombre}?`)) return;
    ejecutar(() => eliminarUsuario(u.id), 'Cuenta eliminada.');
  };

  return (
    <div>
      <Cabecera titulo="Usuarios" subtitulo="Cuentas registradas y sus roles" onVolver={onVolver} />
      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
      {errorAccion && <div className="alert alert-danger py-2" role="alert">{errorAccion}</div>}
      {cargando && <p className="text-muted" role="status">Cargando usuarios…</p>}
      {aviso && <div className="alert alert-success py-2" role="status">{aviso}</div>}
      <div className="card border-0 shadow-sm"><div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light"><tr><th className="ps-4">Nombre</th><th>Correo</th><th>Comuna</th><th>Rol</th><th /></tr></thead>
          <tbody>
            {usuarios.map((u) => {
              const protegido = u.id === yo?.id; // tu propia cuenta; el servidor además protege al admin principal
              return (
                <tr key={u.id} data-testid="usuario-admin">
                  <td className="ps-4 fw-bold">{u.nombre}</td>
                  <td>{u.email}</td>
                  <td>{u.comuna || '—'}</td>
                  <td>
                    <select className="form-select form-select-sm w-auto" aria-label={`Rol de ${u.nombre}`} value={u.rol} disabled={protegido}
                      onChange={(e) => cambiarRol(u, e.target.value)}>
                      <option value="cliente">cliente</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="text-end pe-3">
                    <button type="button" className="btn btn-sm btn-outline-danger" disabled={protegido} onClick={() => borrar(u)}>Eliminar</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div></div>
    </div>
  );
}
