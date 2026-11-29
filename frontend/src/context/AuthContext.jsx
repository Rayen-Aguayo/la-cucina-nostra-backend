import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { EVENTO_SESION_EXPIRADA, tokens } from '../services/api.js';
import { obtenerPerfil } from '../services/authService.js';

const AuthContext = createContext(null);

/* Sesión real con JWT.
   - Al cargar la página, si hay tokens guardados se pide GET /auth/me: el SERVIDOR confirma
     quién es el usuario y cuál es su rol (el navegador no puede inventarlo).
   - Mientras se confirma, `cargando` es true y las rutas protegidas esperan. */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(() => Boolean(tokens.access() || tokens.refresh()));

  useEffect(() => {
    if (!cargando) return undefined;
    let activo = true;
    obtenerPerfil()
      .then((u) => { if (activo) setUsuario(u); })
      .catch(() => tokens.borrar())            // token inválido o servidor caído: queda sin sesión
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
    // Solo al montar: restaurar la sesión.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Si el refresh token también venció, api.js avisa y se cierra la sesión.
  useEffect(() => {
    const alExpirar = () => setUsuario(null);
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  }, []);

  /* `respuesta` es lo que devuelven login() y registrar(): { accessToken, refreshToken, usuario }. */
  const entrar = useCallback((respuesta) => {
    tokens.guardar(respuesta);
    setUsuario(respuesta.usuario);
  }, []);

  const salir = useCallback(() => {
    tokens.borrar();
    setUsuario(null);
  }, []);

  const valor = useMemo(() => ({
    usuario,
    sesion: usuario,          // alias: parte de la interfaz lee `sesion.nombre`, `sesion.email`…
    cargando,
    autenticado: Boolean(usuario),
    esAdmin: usuario?.rol === 'admin',
    entrar,
    salir,
    /* Reemplaza los datos del usuario (p. ej. tras editar el perfil). */
    actualizarSesion: setUsuario
  }), [usuario, cargando, entrar, salir]);

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
