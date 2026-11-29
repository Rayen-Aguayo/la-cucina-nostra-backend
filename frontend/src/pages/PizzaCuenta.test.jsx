import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, sesionIniciada } from '../test/utils.jsx';
import { USUARIO_CLIENTE, crearOrdenPrueba } from '../test/fixtures.js';
import { obtenerCarrito } from '../data/db.js';
import { PRECIO_BASE } from '../utils/pizza.js';
import { crearOrden, misOrdenes } from '../services/ordenesService.js';
import { actualizarPerfil, cambiarPassword } from '../services/authService.js';

// Los botones de ingredientes tienen la clase topping-btn (el nombre accesible empieza con el emoji).
const elegir = (nombre) =>
  userEvent.click(screen.getAllByRole('button').find((b) => b.classList.contains('topping-btn') && b.textContent.includes(nombre)));
const poner = () => userEvent.click(screen.getByRole('button', { name: /^\+ Agregar/ }));

describe('Arma tu pizza', () => {
  it('sin ingredientes no se puede agregar al carrito', async () => {
    await renderApp('/armar-pizza');
    expect(screen.getByRole('button', { name: /agregar al carrito/i })).toBeDisabled();
    expect(screen.getByTestId('precio-pizza')).toHaveTextContent('$7.900');
  });

  it('el precio sube con cada ingrediente y la pizza llega al carrito con sus ingredientes', async () => {
    await renderApp('/armar-pizza');
    await elegir('Pepperoni'); await poner(); await poner();
    await elegir('Queso extra'); await poner();
    expect(screen.getByTestId('precio-pizza')).toHaveTextContent(`$${(PRECIO_BASE + 2 * 1300 + 1000).toLocaleString('es-CL')}`);

    await userEvent.click(screen.getByRole('button', { name: /agregar al carrito/i }));
    expect(await screen.findByText(/pizza agregada al carrito/i)).toBeInTheDocument();
    expect(obtenerCarrito()).toHaveLength(1);

    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /ver carrito/i }));
    const linea = await screen.findByTestId('item-carrito');
    expect(linea).toHaveTextContent('Pizza personalizada');
    expect(within(linea).getByTestId('ingredientes-carrito')).toHaveTextContent('Pepperoni × 2');
    expect(screen.getByTestId('total-carrito')).toHaveTextContent('$11.500');
  });

  it('"Ir a pagar" lleva al checkout con la pizza en la tabla', async () => {
    sesionIniciada(USUARIO_CLIENTE);
    await renderApp('/armar-pizza');
    await elegir('Tomate'); await poner();
    await userEvent.click(screen.getByRole('button', { name: /agregar al carrito/i }));
    await userEvent.click(await screen.findByRole('button', { name: /ir a pagar/i }));
    expect(await screen.findByTestId('fila-item')).toHaveTextContent('Pizza personalizada');
  });

  it('el máximo de ingredientes bloquea seguir agregando', async () => {
    await renderApp('/armar-pizza');
    await elegir('Ajo');
    for (let i = 0; i < 32; i++) await poner();
    expect(screen.getByText(/máximo de 30 ingredientes/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^\+ Agregar/ })).toBeDisabled();
  });

  it('una pizza personalizada aún no se puede pagar en línea: se avisa y no se llama al servidor', async () => {
    sesionIniciada({ ...USUARIO_CLIENTE, region: 'Región Metropolitana de Santiago', comuna: 'Cerrillos' });
    await renderApp('/armar-pizza');
    await elegir('Jamón'); await poner();
    await userEvent.click(screen.getByRole('button', { name: /agregar al carrito/i }));
    await userEvent.click(await screen.findByRole('button', { name: /ir a pagar/i }));

    expect(await screen.findByText(/pizzas personalizadas aún no se pueden pagar/i)).toBeInTheDocument();
    const pagar = screen.getByRole('button', { name: /pagar ahora/i });
    expect(pagar).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/^Calle/), 'Los Crisantemos 123');
    await userEvent.click(pagar);
    expect(crearOrden).not.toHaveBeenCalled();
    expect(obtenerCarrito()).toHaveLength(1);
  });
});

describe('Mi cuenta', () => {
  const ANA = { ...USUARIO_CLIENTE, nombre: 'Ana Silva', region: 'Región de Ñuble', comuna: 'Chillán' };

  it('exige sesión y el menú de usuario lleva a la cuenta', async () => {
    await renderApp('/mi-cuenta');
    expect(await screen.findByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument();
  });

  it('muestra los datos actuales y los campos tienen autocompletado', async () => {
    sesionIniciada(ANA);
    await renderApp('/mi-cuenta');
    expect(await screen.findByLabelText(/^Nombre completo/)).toHaveValue('Ana Silva');
    expect(screen.getByLabelText(/^Nombre completo/)).toHaveAttribute('autocomplete', 'name');
    expect(screen.getByLabelText(/^Comuna/)).toHaveValue('Chillán');
    expect(screen.getByLabelText(/^Correo/)).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Nueva contraseña')).toHaveAttribute('autocomplete', 'new-password');
  });

  it('valida en el navegador y luego guarda los datos con PUT /auth/me', async () => {
    sesionIniciada(ANA);
    actualizarPerfil.mockResolvedValue({ ...ANA, nombre: 'Ana María Silva', region: 'Región Metropolitana de Santiago', comuna: 'Cerrillos' });
    await renderApp('/mi-cuenta');
    const nombre = await screen.findByLabelText(/^Nombre completo/);
    await userEvent.clear(nombre);
    await userEvent.type(screen.getByLabelText(/^Teléfono/), '123');
    await userEvent.click(screen.getByRole('button', { name: /guardar datos/i }));
    expect(screen.getByText(/nombre es obligatorio|nombre/i, { selector: '.invalid-feedback' })).toBeInTheDocument();
    expect(screen.getByText(/celular válido/i)).toBeInTheDocument();
    expect(actualizarPerfil).not.toHaveBeenCalled();

    await userEvent.type(nombre, 'Ana María Silva');
    await userEvent.clear(screen.getByLabelText(/^Teléfono/));
    await userEvent.selectOptions(screen.getByLabelText(/^Región/), 'Región Metropolitana de Santiago');
    expect(screen.getByLabelText(/^Comuna/)).toHaveValue(''); // se reinicia al cambiar la región
    await userEvent.selectOptions(screen.getByLabelText(/^Comuna/), 'Cerrillos');
    await userEvent.click(screen.getByRole('button', { name: /guardar datos/i }));

    expect(await screen.findByText(/tus datos se actualizaron/i)).toBeInTheDocument();
    expect(actualizarPerfil).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Ana María Silva', comuna: 'Cerrillos' }));
    expect(screen.getByTestId('saludo')).toHaveTextContent('Ana');
  });

  it('la contraseña actual la verifica el servidor: error primero, éxito después', async () => {
    sesionIniciada(ANA);
    cambiarPassword
      .mockRejectedValueOnce({ response: { status: 400, data: { mensaje: 'La contraseña actual no coincide.' } } })
      .mockResolvedValueOnce();
    await renderApp('/mi-cuenta');
    await userEvent.type(await screen.findByLabelText('Contraseña actual'), 'Incorrecta1');
    await userEvent.type(screen.getByLabelText('Nueva contraseña'), 'Nueva2024x');
    await userEvent.type(screen.getByLabelText(/^Repetir/), 'Nueva2024x');
    await userEvent.click(screen.getByRole('button', { name: /cambiar contraseña/i }));
    expect(await screen.findByText(/contraseña actual no coincide/i)).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText('Contraseña actual'));
    await userEvent.type(screen.getByLabelText('Contraseña actual'), 'Pasta2024');
    await userEvent.click(screen.getByRole('button', { name: /cambiar contraseña/i }));
    expect(await screen.findByText(/contraseña se actualizó/i)).toBeInTheDocument();
    expect(cambiarPassword).toHaveBeenLastCalledWith('Pasta2024', 'Nueva2024x');
  });

  it('"Mis compras" muestra lo que entrega el servidor, con estado y acción según el pago', async () => {
    sesionIniciada(ANA);
    const itemsCompra = [{ id: 1, productoId: 1, nombre: 'Bruschetta', imagen: '', precio: 5500, cantidad: 1, subtotal: 5500 }];
    misOrdenes.mockResolvedValue([
      crearOrdenPrueba({ id: 8, estado: 'rechazada', items: itemsCompra, total: 5500 }),
      crearOrdenPrueba({ id: 7, estado: 'pagada', items: itemsCompra, total: 5500 })
    ]);
    await renderApp('/mi-cuenta?tab=compras');
    const filas = await screen.findAllByTestId('pedido');
    expect(filas).toHaveLength(2);
    expect(within(filas[0]).getByRole('link', { name: /reintentar pago/i })).toBeInTheDocument();
    expect(within(filas[1]).getByRole('link', { name: /ver boleta/i })).toBeInTheDocument();
    expect(screen.getByTestId('resumen-compras')).toHaveTextContent(/1 compra pagada · total gastado \$5\.500/);
  });

  it('sin compras invita a pedir', async () => {
    sesionIniciada(ANA);
    await renderApp('/mi-cuenta?tab=compras');
    expect(await screen.findByText(/aún no has hecho compras/i)).toBeInTheDocument();
  });
});
