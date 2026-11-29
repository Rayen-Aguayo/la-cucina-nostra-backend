/* ============================================================
   db.js  —  Almacenamiento LOCAL del navegador (solo el carrito).
   Productos, usuarios, sesión, órdenes y mensajes ya NO viven aquí:
   los entrega el backend por REST (ver /services).
   El carrito sí es estado del cliente hasta que se paga.
   ============================================================ */

export const KEYS = {
  CARRITO: 'lcn_carrito'
};

export const CATEGORIAS = ['Entradas', 'Desayuno', 'Almuerzo', 'Cena'];

function leer(clave, porDefecto) {
  try {
    const crudo = localStorage.getItem(clave);
    return crudo === null ? porDefecto : JSON.parse(crudo);
  } catch {
    return porDefecto;
  }
}

function escribir(clave, valor) {
  localStorage.setItem(clave, JSON.stringify(valor));
}

/* Cada ítem del carrito: { id, cantidad } (o { id, cantidad, personalizada } para pizzas armadas). */
export function obtenerCarrito() {
  const carrito = leer(KEYS.CARRITO, []);
  return Array.isArray(carrito) ? carrito : [];
}

export function guardarCarrito(items) {
  escribir(KEYS.CARRITO, items);
}

export function vaciarCarritoGuardado() {
  localStorage.removeItem(KEYS.CARRITO);
}
