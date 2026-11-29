import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { PRODUCTOS } from './fixtures.js';
import * as productos from '../services/productosService.js';
import * as auth from '../services/authService.js';
import * as ordenes from '../services/ordenesService.js';
import * as usuarios from '../services/usuariosService.js';
import * as mensajes from '../services/mensajesService.js';

/* Los componentes NUNCA hablan con un servidor real en las pruebas: todos los servicios REST se simulan.
   Cada prueba ajusta lo que necesita con, por ejemplo, vi.mocked(login).mockResolvedValue(...). */
vi.mock('../services/productosService.js', () => ({
  listarProductos: vi.fn(), obtenerProducto: vi.fn(), crearProducto: vi.fn(), actualizarProducto: vi.fn(), eliminarProducto: vi.fn()
}));
vi.mock('../services/authService.js', () => ({
  login: vi.fn(), registrar: vi.fn(), obtenerPerfil: vi.fn(), actualizarPerfil: vi.fn(), cambiarPassword: vi.fn()
}));
vi.mock('../services/ordenesService.js', () => ({
  crearOrden: vi.fn(), misOrdenes: vi.fn(), todasLasOrdenes: vi.fn(), obtenerOrden: vi.fn(), reintentarPago: vi.fn(), cambiarEstadoOrden: vi.fn()
}));
vi.mock('../services/usuariosService.js', () => ({
  listarUsuarios: vi.fn(), actualizarUsuario: vi.fn(), eliminarUsuario: vi.fn()
}));
vi.mock('../services/mensajesService.js', () => ({
  enviarMensaje: vi.fn(), listarMensajes: vi.fn(), eliminarMensaje: vi.fn()
}));

// jsdom no trae matchMedia (GSAP lo necesita). Simulamos "prefiere menos movimiento"
// para que las animaciones no se ejecuten durante las pruebas.
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener() {}, removeEventListener() {},
    addListener() {}, removeListener() {}
  });
}

// Cada prueba parte con localStorage limpio y respuestas por defecto: menú completo, sin sesión, sin datos.
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  productos.listarProductos.mockImplementation(async () => structuredClone(PRODUCTOS));
  productos.obtenerProducto.mockImplementation(async (id) => {
    const p = PRODUCTOS.find((x) => x.id === Number(id));
    if (!p) throw Object.assign(new Error('404'), { response: { status: 404, data: {} } });
    return structuredClone(p);
  });
  auth.obtenerPerfil.mockResolvedValue(null);
  ordenes.misOrdenes.mockResolvedValue([]);
  ordenes.todasLasOrdenes.mockResolvedValue([]);
  usuarios.listarUsuarios.mockResolvedValue([]);
  mensajes.listarMensajes.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
});
