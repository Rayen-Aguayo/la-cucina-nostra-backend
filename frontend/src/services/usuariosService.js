import { http } from './api.js';
import { aUsuario, rolParaApi } from './adaptadores.js';

/* Solo ADMIN. */
export async function listarUsuarios() {
  const { data } = await http.get('/users');
  return data.map(aUsuario);
}

export async function actualizarUsuario(usuario, cambios) {
  const { data } = await http.put(`/users/${usuario.id}`, {
    nombre: usuario.nombre, telefono: usuario.telefono || null,
    region: usuario.region || null, comuna: usuario.comuna || null,
    ...cambios, rol: rolParaApi(cambios.rol ?? usuario.rol)
  });
  return aUsuario(data);
}

export async function eliminarUsuario(id) {
  await http.delete(`/users/${id}`);
}
