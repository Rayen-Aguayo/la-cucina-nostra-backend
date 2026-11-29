import { http } from './api.js';

/* Crear es público (formulario de contacto); listar y eliminar son solo ADMIN. */
export async function enviarMensaje({ nombre, email, mensaje }) {
  const { data } = await http.post('/messages', { nombre, email, mensaje });
  return data;
}

export async function listarMensajes() {
  const { data } = await http.get('/messages');
  return data;
}

export async function eliminarMensaje(id) {
  await http.delete(`/messages/${id}`);
}
