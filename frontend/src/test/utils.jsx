import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import { CartProvider } from '../context/CartContext.jsx';
import { CatalogoProvider } from '../context/CatalogoContext.jsx';
import * as auth from '../services/authService.js';
import { KEY_ACCESS, KEY_REFRESH } from '../services/api.js';

/* Renderiza un componente con router y proveedores de contexto. */
export function renderConApp(ui, { ruta = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <AuthProvider>
        <CatalogoProvider>
          <CartProvider>{ui}</CartProvider>
        </CatalogoProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

/* Renderiza la aplicación completa (rutas + layout) en la ruta indicada. */
export async function renderApp(ruta = '/') {
  const { default: App } = await import('../App.jsx');
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
    </MemoryRouter>
  );
}

/* Deja una sesión "ya iniciada": hay tokens guardados y GET /auth/me confirma quién es el usuario. */
export function sesionIniciada(usuario) {
  localStorage.setItem(KEY_ACCESS, 'token-de-prueba');
  localStorage.setItem(KEY_REFRESH, 'refresh-de-prueba');
  auth.obtenerPerfil.mockResolvedValue(usuario);
}
