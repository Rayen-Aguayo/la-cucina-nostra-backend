/* El backend usa ADMIN/CLIENTE y PAGADA/RECHAZADA/PENDIENTE (mayúsculas) y deja el id del producto
   en `productoId`. La interfaz usa minúsculas y `id`. Estas funciones traducen UNA sola vez,
   en el borde, para no tocar el resto de la aplicación. */

export const aUsuario = (u) => (u ? { ...u, rol: String(u.rol ?? 'CLIENTE').toLowerCase(), telefono: u.telefono ?? '', region: u.region ?? '', comuna: u.comuna ?? '' } : null);

export const aProducto = (p) => ({
  ...p,
  precio: Number(p.precio),
  precioOferta: p.precioOferta == null ? null : Number(p.precioOferta),
  alergenos: p.alergenos ?? [],
  etiquetas: p.etiquetas ?? [],
  stock: p.stock ?? 0
});

export const aOrden = (o) => ({
  ...o,
  estado: String(o.estado).toLowerCase(),
  total: Number(o.total),
  direccion: { ...o.direccion, departamento: o.direccion?.departamento ?? '', indicaciones: o.direccion?.indicaciones ?? '' },
  items: o.items.map((i) => ({ ...i, id: i.productoId, precio: Number(i.precio), subtotal: Number(i.subtotal) }))
});

/* Del formulario (minúsculas) al backend (enumeración en mayúsculas). */
export const rolParaApi = (rol) => String(rol).toUpperCase();
export const estadoParaApi = (estado) => String(estado).toUpperCase();
