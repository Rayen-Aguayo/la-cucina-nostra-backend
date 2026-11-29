import axios from 'axios';

/* ============================================================
   api.js — cliente HTTP único hacia el backend (Spring Boot).
   - Adjunta "Authorization: Bearer <accessToken>" en cada petición.
   - Si el servidor responde 401 (access token vencido) intenta UNA renovación
     con el refresh token y repite la petición; si no se puede, cierra la sesión.
   - Los tokens viven en localStorage para que la sesión sobreviva a una recarga.
   ============================================================ */
export const API_URL = import.meta.env?.VITE_API_URL ?? 'http://localhost:8080/api';

export const KEY_ACCESS = 'lcn_access';
export const KEY_REFRESH = 'lcn_refresh';
export const EVENTO_SESION_EXPIRADA = 'lcn:sesion-expirada';

export const tokens = {
  access: () => localStorage.getItem(KEY_ACCESS),
  refresh: () => localStorage.getItem(KEY_REFRESH),
  guardar: ({ accessToken, refreshToken }) => {
    localStorage.setItem(KEY_ACCESS, accessToken);
    localStorage.setItem(KEY_REFRESH, refreshToken);
  },
  borrar: () => {
    localStorage.removeItem(KEY_ACCESS);
    localStorage.removeItem(KEY_REFRESH);
  }
};

export const http = axios.create({ baseURL: API_URL, timeout: 8000 });

/* Rutas de autenticación: un 401 ahí significa "credenciales incorrectas", no "token vencido". */
const esRutaAuth = (url = '') => /\/auth\/(login|register|refresh)/.test(url);

http.interceptors.request.use((config) => {
  const token = tokens.access();
  if (token && !esRutaAuth(config.url)) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* Si varias peticiones fallan a la vez con 401, se renueva una sola vez y todas esperan el mismo resultado. */
let renovando = null;

function renovarTokens() {
  const refreshToken = tokens.refresh();
  if (!refreshToken) return Promise.reject(new Error('Sin refresh token'));
  if (!renovando) {
    // Se usa axios "pelado" (no `http`) para no caer en este mismo interceptor.
    renovando = axios.post(`${API_URL}/auth/refresh`, { refreshToken }, { timeout: 8000 })
      .then(({ data }) => {
        tokens.guardar(data);
        return data.accessToken;
      })
      .finally(() => { renovando = null; });
  }
  return renovando;
}

http.interceptors.response.use(
  (respuesta) => respuesta,
  async (error) => {
    const original = error.config;
    const vencido = error.response?.status === 401 && original && !original._reintentado && !esRutaAuth(original.url);
    if (!vencido || !tokens.refresh()) return Promise.reject(error);

    original._reintentado = true;
    try {
      const nuevo = await renovarTokens();
      original.headers.Authorization = `Bearer ${nuevo}`;
      return http(original);
    } catch {
      tokens.borrar();
      window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
      return Promise.reject(error);
    }
  }
);

/* Texto de error listo para mostrar al usuario (usa el formato { mensaje, campos } del backend). */
export function mensajeDeError(error, porDefecto = 'Ocurrió un error. Intenta nuevamente.') {
  if (!error?.response) return 'No se pudo conectar con el servidor. Revisa tu conexión.';
  const { mensaje, campos } = error.response.data ?? {};
  if (campos && Object.keys(campos).length) return Object.values(campos).join(' · ');
  return mensaje || porDefecto;
}
