import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { obtenerCarrito, guardarCarrito } from '../data/db.js';
import { useCatalogo } from './CatalogoContext.jsx';
import {
  agregarItem, cambiarCantidad, quitarItem, limiteDe, agregarPizzaAlCarrito,
  detallarCarrito, calcularTotal, contarUnidades
} from '../utils/carrito.js';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  // Estado inicial leído desde la "base de datos" (persistencia).
  const { productos } = useCatalogo();
  const [items, setItems] = useState(() => obtenerCarrito());

  // Cada cambio del carrito se guarda automáticamente.
  useEffect(() => {
    guardarCarrito(items);
  }, [items]);

  const valor = useMemo(() => {
    const detalle = detallarCarrito(items, productos);
    return {
      items,
      detalle,
      total: calcularTotal(detalle),
      unidades: contarUnidades(items),
      agregar: (id, n = 1) => {
        const limite = limiteDe(productos.find((p) => p.id === id));
        setItems((prev) => Array.from({ length: n }).reduce((acc) => agregarItem(acc, id, limite), prev));
      },
      cambiar: (id, delta) => {
        const limite = limiteDe(productos.find((p) => p.id === id));
        setItems((prev) => cambiarCantidad(prev, id, delta, limite));
      },
      agregarPizza: (itemPizza) => setItems((prev) => agregarPizzaAlCarrito(prev, itemPizza)),
      quitar: (id) => setItems((prev) => quitarItem(prev, id)),
      vaciar: () => setItems([])
    };
  }, [items, productos]);

  return <CartContext.Provider value={valor}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de <CartProvider>');
  return ctx;
}
