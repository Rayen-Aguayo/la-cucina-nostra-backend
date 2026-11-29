import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { login } from '../services/authService.js';
import { mensajeDeError } from '../services/api.js';
import { validarFormularioLogin } from '../utils/validaciones.js';

export default function Login() {
  const [valores, setValores] = useState({ email: '', password: '' });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const { entrar } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();

  const cambiar = (e) => {
    setValores((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrorGeneral('');
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (enviando) return;
    const nuevos = validarFormularioLogin(valores);
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;

    setEnviando(true);
    try {
      const respuesta = await login(valores.email, valores.password);
      entrar(respuesta);
      // Vuelve a la página protegida que se intentó abrir; el admin entra a su panel.
      navigate(state?.from ?? (respuesta.usuario.rol === 'admin' ? '/LaCucinaNostraAdmin' : '/'));
    } catch (error) {
      setErrorGeneral(error.response?.status === 401 ? 'Correo o contraseña incorrectos.' : mensajeDeError(error));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="card-box">
        <div className="text-center">
          <img src="/img/logo.jpg" alt="Logo La Cucina Nostra" className="login-logo" />
        </div>
        <h3>Iniciar Sesión</h3>

        {state?.aviso && !errorGeneral && <div className="alert alert-info py-2" role="status">{state.aviso}</div>}
        {errorGeneral && <div className="alert alert-danger py-2" role="alert">{errorGeneral}</div>}

        <form onSubmit={enviar} noValidate>
          <FormField id="email" label="Correo Electrónico" icono="bi-envelope-fill" type="email"
            placeholder="Ingrese su email" autoComplete="email"
            value={valores.email} onChange={cambiar} error={errores.email} />
          <FormField id="password" label="Contraseña" icono="bi-lock-fill" type="password"
            placeholder="••••••••" autoComplete="current-password"
            value={valores.password} onChange={cambiar} error={errores.password} />
          <button type="submit" className="btn-main" disabled={enviando}>Entrar</button>
        </form>

        <p className="text-center mt-3 small">
          ¿No tienes cuenta? <Link to="/register">Registrarse</Link>
        </p>
        <p className="text-center small mb-0"><Link to="/">← Volver al inicio</Link></p>
      </div>
    </main>
  );
}
