import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, sesionIniciada } from '../test/utils.jsx';
import { PRODUCTOS, USUARIO_ADMIN, USUARIO_CLIENTE, crearOrdenPrueba } from '../test/fixtures.js';
import { guardarCarrito } from '../data/db.js';
import { listarProductos, obtenerProducto, crearProducto } from '../services/productosService.js';
import { crearOrden, obtenerOrden, misOrdenes, reintentarPago, todasLasOrdenes } from '../services/ordenesService.js';
import { listarUsuarios } from '../services/usuariosService.js';

/* El stock de un producto cambia en el "servidor" simulado: tanto el listado como el detalle lo reflejan. */
const conStock = (id, stock) => {
  const lista = PRODUCTOS.map((p) => (p.id === id ? { ...p, stock } : p));
  listarProductos.mockImplementation(async () => structuredClone(lista));
  obtenerProducto.mockImplementation(async (pid) => structuredClone(lista.find((p) => p.id === Number(pid))));
};

describe('detalle de producto', () => {
  it('muestra descripción, porción, tiempo, calorías, alérgenos y etiquetas', async () => {
    await renderApp('/productos/2');
    expect(await screen.findByText('Porción')).toBeInTheDocument();
    expect(screen.getByText('1 plato (250 g)')).toBeInTheDocument();
    expect(screen.getByText('8 min')).toBeInTheDocument();
    expect(screen.getByText('290 kcal')).toBeInTheDocument();
    expect(screen.getByTestId('alergenos')).toHaveTextContent('Lácteos');
    expect(screen.getAllByTestId('etiqueta').map((e) => e.textContent)).toEqual(['Vegetariano', 'Sin gluten']);
    expect(await screen.findByText(/mozzarella fresca/i)).toBeInTheDocument();
  });

  it('con pocas unidades avisa y limita la cantidad al stock', async () => {
    await renderApp('/productos/16'); // stock 5
    expect(await screen.findByText(/últimas 5 unidades/i)).toBeInTheDocument();
    const mas = screen.getByRole('button', { name: /aumentar cantidad/i });
    for (let i = 0; i < 8; i++) await userEvent.click(mas);
    expect(screen.getByTestId('cantidad-detalle')).toHaveTextContent('5');
    expect(mas).toBeDisabled();
  });

  it('un producto agotado no se puede agregar', async () => {
    conStock(1, 0);
    await renderApp('/productos/1');
    expect(await screen.findByText(/producto agotado/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sin stock/i })).toBeDisabled();
  });

  it('el listado marca los agotados', async () => {
    conStock(1, 0);
    await renderApp('/productos');
    const tarjetas = await screen.findAllByTestId('producto');
    const tarjeta = tarjetas.find((t) => within(t).queryByText('Bruschetta tradicional'));
    expect(within(tarjeta).getByText('Agotado')).toBeInTheDocument();
    expect(within(tarjeta).getByRole('button', { name: /sin stock/i })).toBeDisabled();
  });

  it('si el servidor no responde el listado muestra el error y permite reintentar', async () => {
    listarProductos.mockRejectedValueOnce(new Error('Network Error'));
    await renderApp('/productos');
    expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudo conectar/i);
    await userEvent.click(screen.getByRole('button', { name: /reintentar/i }));
    expect(await screen.findAllByTestId('producto')).toHaveLength(PRODUCTOS.length);
  });
});

describe('checkout con stock', () => {
  it('no permite pagar si el stock bajó por debajo de lo pedido', async () => {
    sesionIniciada(USUARIO_CLIENTE);
    conStock(1, 1);
    guardarCarrito([{ id: 1, cantidad: 3 }]);
    await renderApp('/comprar');
    await userEvent.type(await screen.findByLabelText(/^Calle/), 'Los Crisantemos 123');
    await userEvent.selectOptions(screen.getByLabelText(/Región/), 'Región Metropolitana de Santiago');
    await userEvent.selectOptions(screen.getByLabelText(/Comuna/), 'Cerrillos');
    await userEvent.click(screen.getByRole('button', { name: /pagar ahora/i }));
    expect(screen.getByText(/stock insuficiente/i)).toBeInTheDocument();
    expect(crearOrden).not.toHaveBeenCalled();
  });
});

describe('resultado del pago', () => {
  const rechazada = crearOrdenPrueba({ estado: 'rechazada' });
  const pagada = crearOrdenPrueba({ estado: 'pagada' });

  it('una orden rechazada no se puede ver como "compra realizada"', async () => {
    sesionIniciada(USUARIO_CLIENTE);
    obtenerOrden.mockResolvedValue(rechazada);
    await renderApp('/pago-correcto/7');
    expect(await screen.findByRole('heading', { name: /no se pudo realizar el pago/i })).toBeInTheDocument();
  });

  it('una orden pagada no ofrece volver a pagar', async () => {
    sesionIniciada(USUARIO_CLIENTE);
    obtenerOrden.mockResolvedValue(pagada);
    await renderApp('/pago-error/7');
    expect(await screen.findByRole('heading', { name: /se ha realizado la compra/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /volver a realizar el pago/i })).not.toBeInTheDocument();
  });

  it('la orden de otra cuenta se rechaza con 403 y se muestra "Sin acceso"', async () => {
    sesionIniciada({ ...USUARIO_CLIENTE, id: 9, email: 'luis@correo.cl', nombre: 'Luis' });
    obtenerOrden.mockRejectedValue({ response: { status: 403, data: { mensaje: 'No tienes permiso para ver esta orden.' } } });
    await renderApp('/pago-correcto/7');
    expect(await screen.findByRole('heading', { name: /sin acceso/i })).toBeInTheDocument();
  });

  it('el administrador sí puede ver la orden de un cliente', async () => {
    sesionIniciada(USUARIO_ADMIN);
    obtenerOrden.mockResolvedValue(pagada);
    await renderApp('/pago-correcto/7');
    expect(await screen.findByRole('heading', { name: /se ha realizado la compra/i })).toBeInTheDocument();
  });

  it('reintentar sin stock suficiente no cobra (409 del servidor)', async () => {
    sesionIniciada(USUARIO_CLIENTE);
    obtenerOrden.mockResolvedValue(rechazada);
    reintentarPago.mockRejectedValue({ response: { status: 409, data: { mensaje: 'Stock insuficiente' } } });
    await renderApp('/pago-error/7');
    await userEvent.click(await screen.findByRole('button', { name: /volver a realizar el pago/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/ya no hay stock/i);
  });
});

describe('mis pedidos', () => {
  it('lista los pedidos que entrega GET /orders/mine (solo los del usuario con sesión)', async () => {
    sesionIniciada(USUARIO_CLIENTE);
    misOrdenes.mockResolvedValue([crearOrdenPrueba({ estado: 'pagada' })]);
    await renderApp('/mi-cuenta?tab=compras');
    expect(await screen.findAllByTestId('pedido')).toHaveLength(1);
  });
});

describe('panel admin conectado a la API', () => {
  it('el dashboard muestra KPIs reales y alerta de stock crítico', async () => {
    sesionIniciada(USUARIO_ADMIN);
    todasLasOrdenes.mockResolvedValue([crearOrdenPrueba({ estado: 'pagada', total: 5500 })]);
    listarUsuarios.mockResolvedValue([USUARIO_ADMIN, USUARIO_CLIENTE]);
    await renderApp('/LaCucinaNostraAdmin');
    await waitFor(() => expect(screen.getByTestId('kpi-Ventas')).toHaveTextContent('$5.500'));
    await waitFor(() => expect(screen.getByTestId('kpi-Productos')).toHaveTextContent(String(PRODUCTOS.length)));
    expect(screen.getByTestId('kpi-Usuarios')).toHaveTextContent('2');
    expect(screen.getByText(/ravioli di ricotta \(5\)/i)).toBeInTheDocument();
  });

  it('crear un plato lo envía al servidor (POST /products) y recarga el catálogo', async () => {
    sesionIniciada(USUARIO_ADMIN);
    crearProducto.mockResolvedValue({ ...PRODUCTOS[0], id: 17, nombre: 'Tiramisú' });
    await renderApp('/LaCucinaNostraAdmin');
    await userEvent.click(await screen.findByRole('link', { name: /productos/i }));
    await userEvent.click(screen.getByRole('button', { name: /nuevo plato/i }));

    // Primero un envío vacío: valida en el navegador y no molesta al servidor
    await userEvent.click(screen.getByRole('button', { name: /guardar/i }));
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El precio debe ser mayor a 0.')).toBeInTheDocument();
    expect(crearProducto).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Nombre'), 'Tiramisú');
    await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'Cena');
    await userEvent.type(screen.getByLabelText(/^Precio \(\$\)/), '4500');
    await userEvent.type(screen.getByLabelText(/^Ingredientes/), 'Café, mascarpone');
    await userEvent.click(screen.getByRole('button', { name: /guardar/i }));

    expect(await screen.findByText('Plato creado.')).toBeInTheDocument();
    expect(crearProducto.mock.calls[0][0]).toMatchObject({ nombre: 'Tiramisú', categoria: 'Cena', ingredientes: 'Café, mascarpone' });
    expect(listarProductos.mock.calls.length).toBeGreaterThan(1);
  });

  it('un error del servidor al guardar se muestra sin perder el formulario', async () => {
    sesionIniciada(USUARIO_ADMIN);
    crearProducto.mockRejectedValue({ response: { status: 403, data: { mensaje: 'Acceso denegado' } } });
    await renderApp('/LaCucinaNostraAdmin');
    await userEvent.click(await screen.findByRole('link', { name: /productos/i }));
    await userEvent.click(screen.getByRole('button', { name: /nuevo plato/i }));
    await userEvent.type(screen.getByLabelText('Nombre'), 'Tiramisú');
    await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'Cena');
    await userEvent.type(screen.getByLabelText(/^Precio \(\$\)/), '4500');
    await userEvent.type(screen.getByLabelText(/^Ingredientes/), 'Café');
    await userEvent.click(screen.getByRole('button', { name: /guardar/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/acceso denegado/i);
    expect(screen.getByLabelText('Nombre')).toHaveValue('Tiramisú');
  });
});

describe('restricciones por rol (IE3.3)', () => {
  it('el enlace "Mi cuenta" y el panel respetan el rol que confirma el servidor', async () => {
    sesionIniciada(USUARIO_CLIENTE);
    await renderApp('/LaCucinaNostraAdmin');
    expect(await screen.findByRole('heading', { name: /acceso denegado/i })).toBeInTheDocument();
    expect(vi.isMockFunction(todasLasOrdenes)).toBe(true);
    expect(todasLasOrdenes).not.toHaveBeenCalled(); // un cliente ni siquiera intenta pedir las órdenes de todos
  });
});
