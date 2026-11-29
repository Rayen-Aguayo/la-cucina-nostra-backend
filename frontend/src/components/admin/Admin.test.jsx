import { describe, it, expect, vi, afterEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, renderConApp, sesionIniciada } from '../../test/utils.jsx';
import { USUARIO_ADMIN, USUARIO_CLIENTE, crearOrdenPrueba } from '../../test/fixtures.js';
import Categorias from './Categorias.jsx';
import Ordenes from './Ordenes.jsx';
import Reportes from './Reportes.jsx';
import Usuarios from './Usuarios.jsx';
import { CATEGORIAS } from '../../data/db.js';
import { todasLasOrdenes, cambiarEstadoOrden } from '../../services/ordenesService.js';
import { listarUsuarios, actualizarUsuario, eliminarUsuario } from '../../services/usuariosService.js';

afterEach(() => vi.restoreAllMocks());

const ITEMS = [{ id: 1, productoId: 1, nombre: 'Bruschetta', imagen: '', precio: 5500, cantidad: 2, subtotal: 11000 }];
const nuevaOrden = (id, estado) =>
  crearOrdenPrueba({ id, numero: `2026112${id}`, estado, items: ITEMS, total: 11000, direccion: { calle: 'Calle 1', departamento: '', region: 'R', comuna: 'Santiago', indicaciones: '' } });

const ANA = { ...USUARIO_CLIENTE, id: 3, nombre: 'Ana Pérez', email: 'ana@correo.cl' };

describe('admin · Categorias', () => {
  it('lista todas las categorías del menú y llama a onVolver', async () => {
    const onVolver = vi.fn();
    renderConApp(<Categorias onVolver={onVolver} />);
    expect(screen.getAllByTestId('categoria-admin')).toHaveLength(CATEGORIAS.length);
    await userEvent.click(screen.getByRole('button', { name: /volver al dashboard/i }));
    expect(onVolver).toHaveBeenCalledTimes(1);
  });
});

describe('admin · Ordenes (GET /orders, solo ADMIN)', () => {
  it('sin órdenes muestra el mensaje vacío', async () => {
    renderConApp(<Ordenes onVolver={() => {}} />);
    expect(await screen.findByText(/no hay órdenes para mostrar/i)).toBeInTheDocument();
  });

  it('filtra por estado y despliega el detalle de una orden', async () => {
    todasLasOrdenes.mockResolvedValue([nuevaOrden(2, 'rechazada'), nuevaOrden(1, 'pagada')]);
    renderConApp(<Ordenes onVolver={() => {}} />);
    expect(await screen.findAllByTestId('orden-admin')).toHaveLength(2);

    await userEvent.click(screen.getByRole('button', { name: 'Rechazada' }));
    expect(screen.getAllByTestId('orden-admin')).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Pendiente' }));
    expect(screen.getByText(/no hay órdenes para mostrar/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Todas' }));
    await userEvent.click(screen.getAllByRole('button', { name: 'Detalle' })[0]);
    expect(screen.getByText(/2 × Bruschetta/)).toBeInTheDocument();
    expect(screen.getByText(/Entrega: Calle 1/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar' }));
    expect(screen.queryByText(/2 × Bruschetta/)).not.toBeInTheDocument();
  });

  it('cambia el estado de una orden con PATCH /orders/{id}/estado y recarga la lista', async () => {
    todasLasOrdenes.mockResolvedValue([nuevaOrden(1, 'rechazada')]);
    cambiarEstadoOrden.mockResolvedValue(nuevaOrden(1, 'pagada'));
    renderConApp(<Ordenes onVolver={() => {}} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Detalle' }));
    await userEvent.selectOptions(screen.getByLabelText('Estado:'), 'pagada');
    expect(cambiarEstadoOrden).toHaveBeenCalledWith(1, 'pagada');
    expect(await screen.findByRole('status')).toHaveTextContent(/ahora está pagada/i);
    expect(todasLasOrdenes).toHaveBeenCalledTimes(2);
  });

  it('si el servidor rechaza el cambio muestra su mensaje', async () => {
    todasLasOrdenes.mockResolvedValue([nuevaOrden(1, 'rechazada')]);
    cambiarEstadoOrden.mockRejectedValue({ response: { status: 409, data: { mensaje: 'Stock insuficiente de Bruschetta para marcar la orden como pagada.' } } });
    renderConApp(<Ordenes onVolver={() => {}} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Detalle' }));
    await userEvent.selectOptions(screen.getByLabelText('Estado:'), 'pagada');
    expect(await screen.findByRole('alert')).toHaveTextContent(/stock insuficiente/i);
  });
});

describe('admin · Reportes', () => {
  it('sin ventas muestra los textos vacíos', () => {
    renderConApp(<Reportes onVolver={() => {}} />);
    expect(screen.getAllByText('Aún no hay ventas.')).toHaveLength(2);
    expect(screen.getByText('Órdenes pagadas')).toBeInTheDocument();
  });

  it('con una orden pagada calcula el plato más vendido', async () => {
    todasLasOrdenes.mockResolvedValue([nuevaOrden(1, 'pagada')]);
    renderConApp(<Reportes onVolver={() => {}} />);
    const top = screen.getByRole('heading', { name: 'Platos más vendidos' }).closest('.card');
    await waitFor(() => expect(within(top).getByText('Bruschetta')).toBeInTheDocument());
    expect(screen.getByRole('heading', { name: /stock crítico/i })).toBeInTheDocument();
  });
});

describe('admin · Perfil', () => {
  it('muestra el correo y el rol del administrador', async () => {
    sesionIniciada(USUARIO_ADMIN);
    await renderApp('/LaCucinaNostraAdmin');
    await userEvent.click(await screen.findByRole('link', { name: /perfil/i }));
    expect(screen.getByRole('heading', { name: 'Perfil' })).toBeInTheDocument();
    expect(screen.getByText(/admin@lacucinanostra\.cl · rol admin/)).toBeInTheDocument();
  });
});

describe('admin · Usuarios (GET/PUT/DELETE /users, solo ADMIN)', () => {
  it('no deja editar tu propia cuenta y permite cambiar el rol de un cliente', async () => {
    sesionIniciada(USUARIO_ADMIN);
    listarUsuarios.mockResolvedValue([USUARIO_ADMIN, ANA]);
    actualizarUsuario.mockResolvedValue({ ...ANA, rol: 'admin' });
    renderConApp(<Usuarios onVolver={() => {}} />);

    await waitFor(() => expect(screen.getByLabelText('Rol de Administrador')).toBeDisabled());
    const selectAna = screen.getByLabelText('Rol de Ana Pérez');
    expect(selectAna).toBeEnabled();

    await userEvent.selectOptions(selectAna, 'admin');
    expect(await screen.findByRole('status')).toHaveTextContent('Ana Pérez ahora es admin.');
    expect(actualizarUsuario).toHaveBeenCalledWith(expect.objectContaining({ id: 3 }), { rol: 'admin' });
  });

  it('muestra el mensaje del servidor si no permite el cambio (p. ej. admin principal)', async () => {
    sesionIniciada(USUARIO_ADMIN);
    listarUsuarios.mockResolvedValue([USUARIO_ADMIN, ANA]);
    actualizarUsuario.mockRejectedValue({ response: { status: 409, data: { mensaje: 'No se puede cambiar el rol del administrador principal.' } } });
    renderConApp(<Usuarios onVolver={() => {}} />);
    await userEvent.selectOptions(await screen.findByLabelText('Rol de Ana Pérez'), 'admin');
    expect(await screen.findByRole('alert')).toHaveTextContent(/administrador principal/i);
  });

  it('elimina una cuenta solo si se confirma', async () => {
    sesionIniciada(USUARIO_ADMIN);
    listarUsuarios.mockResolvedValueOnce([USUARIO_ADMIN, ANA]).mockResolvedValueOnce([USUARIO_ADMIN]);
    eliminarUsuario.mockResolvedValue();
    renderConApp(<Usuarios onVolver={() => {}} />);
    const fila = async () => (await screen.findByText('ana@correo.cl')).closest('tr');

    vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    await userEvent.click(within(await fila()).getByRole('button', { name: 'Eliminar' }));
    expect(eliminarUsuario).not.toHaveBeenCalled();
    expect(screen.getAllByTestId('usuario-admin')).toHaveLength(2);

    vi.spyOn(window, 'confirm').mockReturnValueOnce(true);
    await userEvent.click(within(await fila()).getByRole('button', { name: 'Eliminar' }));
    expect(eliminarUsuario).toHaveBeenCalledWith(3);
    await waitFor(() => expect(screen.getAllByTestId('usuario-admin')).toHaveLength(1));
    expect(screen.getByRole('status')).toHaveTextContent('Cuenta eliminada.');
  });
});
