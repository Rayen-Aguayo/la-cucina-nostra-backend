import { http, tokens } from './api.js';
import { aUsuario } from './adaptadores.js';

/* Cada función devuelve datos ya en el formato de la interfaz y lanza el error de axios si falla
   (el componente lo traduce con mensajeDeError). */

const respuestaAuth = ({ data }) => ({ ...data, usuario: aUsuario(data.usuario) });

export async function login(email, password) {
  return respuestaAuth(await http.post('/auth/login', { email: email.trim(), password }));
}

export async function registrar({ nombre, email, password, telefono, region, comuna }) {
  return respuestaAuth(await http.post('/auth/register', {
    nombre: nombre.trim(), email: email.trim(), password,
    telefono: telefono?.trim() || null, region: region || null, comuna: comuna || null
  }));
}

/* Restaura la sesión al recargar la página: el servidor confirma quién es el dueño del token. */
export async function obtenerPerfil() {
  if (!tokens.access() && !tokens.refresh()) return null;
  const { data } = await http.get('/auth/me');
  return aUsuario(data);
}

export async function actualizarPerfil({ nombre, telefono, region, comuna }) {
  const { data } = await http.put('/auth/me', {
    nombre: nombre.trim(), telefono: telefono?.trim() || null, region: region || null, comuna: comuna || null
  });
  return aUsuario(data);
}

export async function cambiarPassword(passwordActual, passwordNueva) {
  await http.put('/auth/me/password', { passwordActual, passwordNueva });
}
