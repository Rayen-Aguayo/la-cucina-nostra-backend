import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderConApp } from '../test/utils.jsx';
import { USUARIO_ADMIN, USUARIO_CLIENTE } from '../test/fixtures.js';
import Login from './Login.jsx';
import { login } from '../services/authService.js';
import { KEY_ACCESS, KEY_REFRESH } from '../services/api.js';

// Mock de la navegación: comprobamos a dónde se redirige sin cambiar de página.
const navegar = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => navegar
}));

beforeEach(() => navegar.mockClear());

const respuestaAuth = (usuario) => ({ accessToken: 'acceso-1', refreshToken: 'refresco-1', tokenType: 'Bearer', expiresIn: 1800, usuario });

const escribirCredenciales = async (email = 'ana@correo.cl', password = 'Pasta2024') => {
  await userEvent.type(screen.getByLabelText(/correo electrónico/i), email);
  await userEvent.type(screen.getByLabelText(/contraseña/i), password);
  await userEvent.click(screen.getByRole('button', { name: /entrar/i }));
};

describe('<Login />', () => {
  it('no muestra errores al cargar (renderizado condicional)', () => {
    renderConApp(<Login />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('el estado del formulario cambia al escribir', async () => {
    renderConApp(<Login />);
    const email = screen.getByLabelText(/correo electrónico/i);
    await userEvent.type(email, 'ana@correo.cl');
    expect(email).toHaveValue('ana@correo.cl');
  });

  it('valida campos vacíos al enviar y no llama al servidor', async () => {
    renderConApp(<Login />);
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }));
    expect(screen.getByText('El correo es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('muestra error si el servidor responde 401 y no guarda tokens', async () => {
    login.mockRejectedValue({ response: { status: 401, data: { mensaje: 'Credenciales inválidas' } } });
    renderConApp(<Login />);
    await escribirCredenciales('ana@correo.cl', 'incorrecta');
    expect(await screen.findByRole('alert')).toHaveTextContent(/incorrectos/i);
    expect(localStorage.getItem(KEY_ACCESS)).toBeNull();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('si no hay conexión con el servidor lo informa', async () => {
    login.mockRejectedValue(new Error('Network Error'));
    renderConApp(<Login />);
    await escribirCredenciales();
    expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudo conectar/i);
  });

  it('con credenciales válidas guarda los tokens y redirige al inicio', async () => {
    login.mockResolvedValue(respuestaAuth(USUARIO_CLIENTE));
    renderConApp(<Login />);
    await escribirCredenciales();
    await waitFor(() => expect(navegar).toHaveBeenCalledWith('/'));
    expect(login).toHaveBeenCalledWith('ana@correo.cl', 'Pasta2024');
    expect(localStorage.getItem(KEY_ACCESS)).toBe('acceso-1');
    expect(localStorage.getItem(KEY_REFRESH)).toBe('refresco-1');
  });

  it('el administrador entra directo a su panel', async () => {
    login.mockResolvedValue(respuestaAuth(USUARIO_ADMIN));
    renderConApp(<Login />);
    await escribirCredenciales('admin@lacucinanostra.cl', 'Admin123');
    await waitFor(() => expect(navegar).toHaveBeenCalledWith('/LaCucinaNostraAdmin'));
  });
});
