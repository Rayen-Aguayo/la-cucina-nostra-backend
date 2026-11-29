import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, sesionIniciada } from '../test/utils.jsx';
import { USUARIO_CLIENTE } from '../test/fixtures.js';

describe('<Home /> (integración con layout y rutas)', () => {
  it('muestra carrusel, categorías, ofertas, nosotros, blog y contacto', async () => {
    await renderApp('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/comida italiana/i);
    expect(screen.getAllByTestId('slide').length).toBeGreaterThan(1);
    expect(await screen.findByRole('heading', { name: 'Ofertas' })).toBeInTheDocument(); // depende del catálogo (GET /products)
    ['Categorías', 'Sobre nosotros', 'Blog', 'Contacto'].forEach((t) =>
      expect(screen.getByRole('heading', { name: t })).toBeInTheDocument());
  });

  it('agregar un plato actualiza el contador y el monto del carrito, y avisa', async () => {
    await renderApp('/');
    expect(screen.getByTestId('contador-carrito')).toHaveTextContent('0');
    await userEvent.click((await screen.findAllByRole('button', { name: /^agregar$/i }))[0]);
    expect(screen.getByTestId('contador-carrito')).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: /ver carrito/i })).not.toHaveTextContent('Carrito $0');
    expect(screen.getByRole('status')).toHaveTextContent(/se agregó al carrito/i);
  });

  it('las pestañas del menú cambian la categoría mostrada', async () => {
    await renderApp('/');
    await userEvent.click(screen.getByRole('tab', { name: 'Cena' }));
    expect(screen.getByRole('tab', { name: 'Cena' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('Ravioli di Ricotta')).toBeInTheDocument();
  });

  it('con sesión iniciada muestra el saludo y oculta login/registro', async () => {
    sesionIniciada(USUARIO_CLIENTE);
    await renderApp('/');
    expect(await screen.findByTestId('saludo')).toHaveTextContent('Hola, Ana');
    expect(screen.queryByRole('link', { name: /iniciar sesión/i })).not.toBeInTheDocument();
  });

  it('cerrar sesión vuelve a mostrar login y crear cuenta', async () => {
    sesionIniciada(USUARIO_CLIENTE);
    await renderApp('/');
    await userEvent.click(await screen.findByRole('button', { name: /cerrar sesión/i }));
    expect(screen.getByRole('link', { name: /iniciar sesión/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /crear cuenta/i })).toBeInTheDocument();
  });
});
