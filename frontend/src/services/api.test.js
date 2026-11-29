import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios, { AxiosError } from 'axios';
import { http, tokens, mensajeDeError, KEY_ACCESS, KEY_REFRESH, EVENTO_SESION_EXPIRADA } from './api.js';

/* Se reemplaza el "adaptador" de axios (la parte que toca la red) por una función falsa:
   así se prueban los interceptores reales de api.js sin servidor. */
const respuesta = (config, status, data = {}) => ({ data, status, statusText: String(status), headers: {}, config });
const rechazo = (config, status, data = {}) =>
  Promise.reject(new AxiosError(`HTTP ${status}`, 'ERR_BAD_REQUEST', config, null, respuesta(config, status, data)));

const adaptadorOriginal = http.defaults.adapter;
afterEach(() => { http.defaults.adapter = adaptadorOriginal; vi.restoreAllMocks(); });
beforeEach(() => { tokens.guardar({ accessToken: 'viejo', refreshToken: 'refresco' }); });

describe('services/api · tokens', () => {
  it('guarda y borra los tokens en localStorage (la sesión sobrevive a una recarga)', () => {
    expect(localStorage.getItem(KEY_ACCESS)).toBe('viejo');
    expect(tokens.refresh()).toBe('refresco');
    expect(localStorage.getItem(KEY_REFRESH)).toBe('refresco');
    tokens.borrar();
    expect(tokens.access()).toBeNull();
    expect(tokens.refresh()).toBeNull();
  });
});

describe('services/api · interceptor de petición', () => {
  it('agrega "Authorization: Bearer <token>" a las rutas protegidas', async () => {
    const adaptador = vi.fn(async (config) => respuesta(config, 200, []));
    http.defaults.adapter = adaptador;
    await http.get('/orders/mine');
    expect(adaptador.mock.calls[0][0].headers.Authorization).toBe('Bearer viejo');
  });

  it('no envía el token a /auth/login', async () => {
    const adaptador = vi.fn(async (config) => respuesta(config, 200, {}));
    http.defaults.adapter = adaptador;
    await http.post('/auth/login', {});
    expect(adaptador.mock.calls[0][0].headers.Authorization).toBeUndefined();
  });
});

describe('services/api · renovación del access token (401)', () => {
  it('ante un 401 renueva con el refresh token y repite la petición', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { accessToken: 'nuevo', refreshToken: 'refresco2' } });
    const adaptador = vi.fn(async (config) =>
      config.headers.Authorization === 'Bearer nuevo' ? respuesta(config, 200, ['ok']) : rechazo(config, 401));
    http.defaults.adapter = adaptador;

    const { data } = await http.get('/orders/mine');

    expect(data).toEqual(['ok']);
    expect(post).toHaveBeenCalledWith(expect.stringContaining('/auth/refresh'), { refreshToken: 'refresco' }, expect.anything());
    expect(adaptador).toHaveBeenCalledTimes(2);
    expect(tokens.access()).toBe('nuevo');
    expect(tokens.refresh()).toBe('refresco2');
  });

  it('si el refresh token también venció, borra la sesión y avisa a la aplicación', async () => {
    vi.spyOn(axios, 'post').mockRejectedValue(new Error('refresh vencido'));
    http.defaults.adapter = vi.fn(async (config) => rechazo(config, 401));
    const aviso = vi.fn();
    window.addEventListener(EVENTO_SESION_EXPIRADA, aviso);

    await expect(http.get('/orders/mine')).rejects.toBeTruthy();

    expect(tokens.access()).toBeNull();
    expect(aviso).toHaveBeenCalledTimes(1);
    window.removeEventListener(EVENTO_SESION_EXPIRADA, aviso);
  });

  it('un 401 en el login (credenciales malas) NO intenta renovar', async () => {
    const post = vi.spyOn(axios, 'post');
    http.defaults.adapter = vi.fn(async (config) => rechazo(config, 401, { mensaje: 'Credenciales inválidas' }));
    await expect(http.post('/auth/login', {})).rejects.toBeTruthy();
    expect(post).not.toHaveBeenCalled();
    expect(tokens.access()).toBe('viejo');
  });

  it('un 403 (sin permiso) no cierra la sesión', async () => {
    http.defaults.adapter = vi.fn(async (config) => rechazo(config, 403));
    await expect(http.get('/users')).rejects.toBeTruthy();
    expect(tokens.access()).toBe('viejo');
  });
});

describe('services/api · mensajeDeError', () => {
  const conRespuesta = (status, data) => ({ response: { status, data } });

  it('usa el mensaje que envía el backend', () => {
    expect(mensajeDeError(conRespuesta(409, { mensaje: 'Stock insuficiente' }))).toBe('Stock insuficiente');
  });

  it('une los errores por campo cuando hay validaciones', () => {
    expect(mensajeDeError(conRespuesta(400, { mensaje: 'Hay campos inválidos.', campos: { email: 'Correo inválido', nombre: 'Muy corto' } })))
      .toBe('Correo inválido · Muy corto');
  });

  it('sin respuesta del servidor avisa que no hay conexión', () => {
    expect(mensajeDeError(new Error('Network Error'))).toMatch(/no se pudo conectar/i);
  });

  it('usa el texto por defecto si el servidor no explica el error', () => {
    expect(mensajeDeError(conRespuesta(500, {}), 'Falló')).toBe('Falló');
  });
});
