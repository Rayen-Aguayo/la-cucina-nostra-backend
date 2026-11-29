import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, sesionIniciada } from '../test/utils.jsx';
import { USUARIO_ADMIN, USUARIO_CLIENTE } from '../test/fixtures.js';
import { obtenerPerfil } from '../services/authService.js';
import { KEY_ACCESS } from '../services/api.js';

describe('Rutas protegidas (la sesión la confirma el servidor)', () => {
  it('sin sesión, el panel admin redirige al login con aviso', async () => {
    await renderApp('/LaCucinaNostraAdmin');
    expect(await screen.findByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/inicia sesión/i);
  });

  it('un cliente ve "Acceso denegado" en el panel admin', async () => {
    sesionIniciada(USUARIO_CLIENTE);
    await renderApp('/LaCucinaNostraAdmin');
    expect(await screen.findByRole('heading', { name: /acceso denegado/i })).toBeInTheDocument();
    expect(screen.queryByText(/panel administrativo/i)).not.toBeInTheDocument();
  });

  it('un cliente que se escribe rol admin en el navegador sigue bloqueado: manda el servidor', async () => {
    sesionIniciada(USUARIO_CLIENTE); // GET /auth/me responde rol "cliente"
    localStorage.setItem('lcn_sesion', JSON.stringify({ ...USUARIO_CLIENTE, rol: 'admin' }));
    await renderApp('/LaCucinaNostraAdmin');
    expect(await screen.findByRole('heading', { name: /acceso denegado/i })).toBeInTheDocument();
  });

  it('un token inválido (el servidor rechaza /auth/me) se trata como sin sesión y se borra', async () => {
    sesionIniciada(USUARIO_ADMIN);
    obtenerPerfil.mockRejectedValue({ response: { status: 401, data: {} } });
    await renderApp('/LaCucinaNostraAdmin');
    expect(await screen.findByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem(KEY_ACCESS)).toBeNull());
  });

  it('al recargar con tokens guardados la sesión se restaura (persistencia)', async () => {
    sesionIniciada(USUARIO_ADMIN);
    await renderApp('/LaCucinaNostraAdmin');
    expect(await screen.findByText(/panel administrativo/i)).toBeInTheDocument();
    expect(obtenerPerfil).toHaveBeenCalledTimes(1);
  });

  it('el administrador entra al panel y cerrar sesión lo devuelve al login borrando los tokens', async () => {
    sesionIniciada(USUARIO_ADMIN);
    await renderApp('/LaCucinaNostraAdmin');
    expect(await screen.findByText(/panel administrativo/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /cerrar sesión/i }));
    expect(await screen.findByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument();
    expect(localStorage.getItem(KEY_ACCESS)).toBeNull();
  });

  it('"Mis pedidos" exige sesión', async () => {
    await renderApp('/mi-cuenta?tab=compras');
    expect(await screen.findByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument();
  });

  it('el checkout exige sesión (el backend solo vende a usuarios con cuenta)', async () => {
    await renderApp('/comprar');
    expect(await screen.findByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument();
  });
});
