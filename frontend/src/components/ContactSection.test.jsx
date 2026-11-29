import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ContactSection from './ContactSection.jsx';
import { enviarMensaje } from '../services/mensajesService.js';

const llenar = async (nombre = 'Ana Silva', email = 'ana@correo.cl', mensaje = 'Quiero reservar una mesa') => {
  await userEvent.type(screen.getByLabelText('Nombre y apellido'), nombre);
  await userEvent.type(screen.getByLabelText('Correo electrónico'), email);
  await userEvent.type(screen.getByLabelText('Mensaje'), mensaje);
};

describe('<ContactSection />', () => {
  it('no muestra errores al inicio y los muestra al enviar vacío (sin llamar al servidor)', async () => {
    render(<ContactSection />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /enviar mensaje/i }));
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El correo es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El mensaje es obligatorio.')).toBeInTheDocument();
    expect(enviarMensaje).not.toHaveBeenCalled();
  });

  it('rechaza un mensaje demasiado corto', async () => {
    render(<ContactSection />);
    await llenar('Ana Silva', 'ana@correo.cl', 'hola');
    await userEvent.click(screen.getByRole('button', { name: /enviar mensaje/i }));
    expect(screen.getByText(/al menos 10 caracteres/i)).toBeInTheDocument();
    expect(enviarMensaje).not.toHaveBeenCalled();
  });

  it('envía el mensaje al servidor (POST /messages), muestra confirmación y limpia el formulario', async () => {
    enviarMensaje.mockResolvedValue({ id: 1 });
    render(<ContactSection />);
    await llenar();
    await userEvent.click(screen.getByRole('button', { name: /enviar mensaje/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/gracias/i);
    expect(enviarMensaje).toHaveBeenCalledTimes(1);
    expect(enviarMensaje.mock.calls[0][0]).toMatchObject({ nombre: 'Ana Silva', email: 'ana@correo.cl' });
    expect(screen.getByLabelText('Nombre y apellido')).toHaveValue('');
  });

  it('si el servidor falla muestra el error y conserva lo escrito', async () => {
    enviarMensaje.mockRejectedValue(new Error('Network Error'));
    render(<ContactSection />);
    await llenar();
    await userEvent.click(screen.getByRole('button', { name: /enviar mensaje/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/no se pudo conectar/i);
    expect(screen.getByLabelText('Nombre y apellido')).toHaveValue('Ana Silva');
  });
});

describe('ContactSection · autocompletado (IE1.2)', () => {
  it('declara autocomplete en nombre y correo', () => {
    render(<ContactSection />);
    expect(screen.getByLabelText(/nombre y apellido/i)).toHaveAttribute('autocomplete', 'name');
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveAttribute('autocomplete', 'email');
  });
});
