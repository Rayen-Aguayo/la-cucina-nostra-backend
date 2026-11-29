import { describe, it, expect, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, sesionIniciada } from '../test/utils.jsx';
import { USUARIO_CLIENTE, crearOrdenPrueba } from '../test/fixtures.js';
import { obtenerCarrito, guardarCarrito } from '../data/db.js';
import { crearOrden, obtenerOrden, reintentarPago } from '../services/ordenesService.js';
import { listarProductos } from '../services/productosService.js';

const conCarrito = () => guardarCarrito([{ id: 1, cantidad: 2 }, { id: 2, cantidad: 1 }]); // 11.000 + 6.900 (oferta)

const ITEMS_ORDEN = [
  { id: 1, productoId: 1, nombre: 'Bruschetta tradicional', imagen: '', precio: 5500, cantidad: 2, subtotal: 11000 },
  { id: 2, productoId: 2, nombre: 'Ensalada Caprese', imagen: '', precio: 6900, cantidad: 1, subtotal: 6900 }
];
const ordenPagada = crearOrdenPrueba({ estado: 'pagada', items: ITEMS_ORDEN, total: 17900 });
const ordenRechazada = crearOrdenPrueba({ estado: 'rechazada', items: ITEMS_ORDEN, total: 17900 });

beforeEach(() => sesionIniciada(USUARIO_CLIENTE)); // el checkout exige sesión

async function llenarDireccion() {
  await userEvent.type(await screen.findByLabelText(/^Calle/), 'Los Crisantemos 123');
  await userEvent.selectOptions(screen.getByLabelText(/Región/), 'Región Metropolitana de Santiago');
  await userEvent.selectOptions(screen.getByLabelText(/Comuna/), 'Cerrillos');
}

async function llenarCliente() {
  await userEvent.type(await screen.findByLabelText(/^Nombre/), 'Pedro');
  await userEvent.type(screen.getByLabelText(/^Apellidos/), 'Hacker');
  await userEvent.type(screen.getByLabelText(/^Correo/), 'pedro@correo.cl');
}

/* El checkout autocompleta nombre y correo con la cuenta: se limpian para escribir otros datos. */
async function limpiarCliente() {
  for (const campo of [/^Nombre/, /^Apellidos/, /^Correo/]) await userEvent.clear(await screen.findByLabelText(campo));
}

async function pagar() {
  await limpiarCliente();
  await llenarCliente();
  await llenarDireccion();
  await userEvent.click(screen.getByRole('button', { name: /pagar ahora/i }));
}

describe('Checkout', () => {
  it('con el carrito vacío ofrece ir a los productos', async () => {
    await renderApp('/comprar');
    expect(await screen.findByText(/tu carrito está vacío/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ir a los productos/i })).toBeInTheDocument();
  });

  it('muestra los productos y el total (con precios de oferta)', async () => {
    conCarrito();
    await renderApp('/comprar');
    expect(await screen.findAllByTestId('fila-item')).toHaveLength(2);
    expect(screen.getByTestId('total-a-pagar')).toHaveTextContent('$17.900');
    expect(screen.getByRole('button', { name: /pagar ahora \$17\.900/i })).toBeInTheDocument();
  });

  it('completa los datos del cliente con la cuenta (que confirmó el servidor)', async () => {
    conCarrito();
    sesionIniciada({ ...USUARIO_CLIENTE, nombre: 'Ana Silva Rojas', region: 'Región de Ñuble', comuna: 'Chillán' });
    await renderApp('/comprar');
    expect(await screen.findByLabelText(/^Nombre/)).toHaveValue('Ana');
    expect(screen.getByLabelText(/^Apellidos/)).toHaveValue('Silva Rojas');
    expect(screen.getByLabelText(/^Correo/)).toHaveValue('ana@correo.cl');
    expect(screen.getByLabelText(/Región/)).toHaveValue('Región de Ñuble');
    expect(screen.getByLabelText(/Comuna/)).toHaveValue('Chillán');
  });

  it('valida los campos obligatorios y no llama al servidor', async () => {
    conCarrito();
    await renderApp('/comprar');
    await limpiarCliente();
    await userEvent.click(screen.getByRole('button', { name: /pagar ahora/i }));
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El correo es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La calle es obligatoria.')).toBeInTheDocument();
    expect(screen.getByText('Selecciona una región.')).toBeInTheDocument();
    expect(crearOrden).not.toHaveBeenCalled();
  });

  it('la comuna depende de la región elegida', async () => {
    conCarrito();
    await renderApp('/comprar');
    const comuna = await screen.findByLabelText(/Comuna/);
    expect(comuna).toBeDisabled();
    await userEvent.selectOptions(screen.getByLabelText(/Región/), 'Región de Valparaíso');
    expect(comuna).toBeEnabled();
    expect(within(comuna).getByRole('option', { name: 'Viña del Mar' })).toBeInTheDocument();
    expect(within(comuna).queryByRole('option', { name: 'Cerrillos' })).not.toBeInTheDocument();
  });

  it('pago exitoso: envía solo id y cantidad, vacía el carrito y muestra la compra', async () => {
    crearOrden.mockResolvedValue(ordenPagada);
    obtenerOrden.mockResolvedValue(ordenPagada);
    conCarrito();
    await renderApp('/comprar');
    await pagar();

    expect(await screen.findByRole('heading', { name: /se ha realizado la compra/i })).toBeInTheDocument();
    expect(screen.getByText(/Total pagado: \$17\.900/)).toBeInTheDocument();
    expect(crearOrden).toHaveBeenCalledTimes(1);
    const enviado = crearOrden.mock.calls[0][0];
    expect(enviado.items.map((i) => [i.id, i.cantidad])).toEqual([[1, 2], [2, 1]]);
    expect(enviado.cliente).toMatchObject({ nombre: 'Pedro', email: 'pedro@correo.cl' });
    expect(obtenerCarrito()).toEqual([]);
    expect(listarProductos.mock.calls.length).toBeGreaterThan(1); // el stock cambió: se vuelve a pedir el catálogo
    expect(screen.getByRole('button', { name: /imprimir boleta/i })).toBeInTheDocument();
  });

  it('pago rechazado: muestra el error y conserva el carrito', async () => {
    crearOrden.mockResolvedValue(ordenRechazada);
    obtenerOrden.mockResolvedValue(ordenRechazada);
    conCarrito();
    await renderApp('/comprar');
    await pagar();

    expect(await screen.findByRole('heading', { name: /no se pudo realizar el pago/i })).toBeInTheDocument();
    expect(obtenerCarrito()).toHaveLength(2);
  });

  it('"Volver a realizar el pago" reintenta (POST /orders/{id}/reintentar-pago) y puede terminar bien', async () => {
    crearOrden.mockResolvedValue(ordenRechazada);
    obtenerOrden.mockResolvedValue(ordenRechazada);
    reintentarPago.mockResolvedValueOnce(ordenRechazada);
    conCarrito();
    await renderApp('/comprar');
    await pagar();
    await screen.findByRole('heading', { name: /no se pudo/i });

    await userEvent.click(screen.getByRole('button', { name: /volver a realizar el pago/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/volvió a fallar/i);

    reintentarPago.mockResolvedValueOnce(ordenPagada);
    obtenerOrden.mockResolvedValue(ordenPagada);
    await userEvent.click(screen.getByRole('button', { name: /volver a realizar el pago/i }));
    expect(await screen.findByRole('heading', { name: /se ha realizado la compra/i })).toBeInTheDocument();
    expect(reintentarPago).toHaveBeenCalledWith(ordenRechazada.id);
  });

  it('si el servidor responde 409 (sin stock) lo muestra y no navega', async () => {
    crearOrden.mockRejectedValue({ response: { status: 409, data: { mensaje: 'Stock insuficiente de Bruschetta tradicional: pediste 2, quedan 1.' } } });
    conCarrito();
    await renderApp('/comprar');
    await pagar();
    expect(await screen.findByRole('alert')).toHaveTextContent(/stock insuficiente de bruschetta/i);
    expect(screen.getByTestId('total-a-pagar')).toBeInTheDocument();
  });

  it('enviar boleta por email muestra la confirmación', async () => {
    crearOrden.mockResolvedValue(ordenPagada);
    obtenerOrden.mockResolvedValue(ordenPagada);
    conCarrito();
    await renderApp('/comprar');
    await pagar();
    await userEvent.click(await screen.findByRole('button', { name: /enviar boleta por email/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Boleta enviada a ana@correo.cl');
  });

  it('una orden inexistente muestra un mensaje', async () => {
    obtenerOrden.mockRejectedValue({ response: { status: 404, data: {} } });
    await renderApp('/pago-correcto/55');
    expect(await screen.findByRole('heading', { name: /orden no encontrada/i })).toBeInTheDocument();
  });

  it('"Realizar pedido" del carrito lateral lleva al checkout', async () => {
    await renderApp('/productos');
    await userEvent.click((await screen.findAllByRole('button', { name: /^agregar$/i }))[0]);
    await userEvent.click(screen.getByRole('button', { name: /ver carrito/i }));
    await userEvent.click(screen.getByRole('button', { name: /realizar pedido/i }));
    expect(await screen.findByTestId('total-a-pagar')).toBeInTheDocument();
  });
});
