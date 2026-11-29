import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { mensajeDeError } from '../services/api.js';
import { listarProductos } from '../services/productosService.js';

const CatalogoContext = createContext(null);

const tieneOferta = (p) => p.precioOferta != null && p.precioOferta < p.precio;

/* Catálogo del servidor (GET /products), cargado una vez y compartido por toda la tienda.
   Ya no hay copia local ni "datos de respaldo": si el backend falla, se muestra el error. */
export function CatalogoProvider({ children }) {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const recargar = useCallback(async () => {
    try {
      setError('');
      setProductos(await listarProductos());
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo cargar el menú.'));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { recargar(); }, [recargar]);

  const valor = useMemo(() => ({
    productos,
    ofertas: productos.filter(tieneOferta),
    cargando,
    error,
    recargar,
    porId: (id) => productos.find((p) => p.id === Number(id)) ?? null,
    porCategoria: (categoria) => productos.filter((p) => p.categoria === categoria)
  }), [productos, cargando, error, recargar]);

  return <CatalogoContext.Provider value={valor}>{children}</CatalogoContext.Provider>;
}

export function useCatalogo() {
  const ctx = useContext(CatalogoContext);
  if (!ctx) throw new Error('useCatalogo debe usarse dentro de <CatalogoProvider>');
  return ctx;
}
