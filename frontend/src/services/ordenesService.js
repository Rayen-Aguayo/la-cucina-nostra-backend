import { http } from './api.js';
import { aOrden, estadoParaApi } from './adaptadores.js';

/* El cliente solo manda productoId y cantidad: el precio y el total los calcula el servidor. */
export async function crearOrden({ cliente, direccion, items }) {
  const { data } = await http.post('/orders', {
    cliente,
    direccion: {
      calle: direccion.calle, departamento: direccion.departamento || null, region: direccion.region,
      comuna: direccion.comuna, indicaciones: direccion.indicaciones || null
    },
    items: items.map(({ id, cantidad }) => ({ productoId: id, cantidad }))
  });
  return aOrden(data);
}

export async function misOrdenes() {
  const { data } = await http.get('/orders/mine');
  return data.map(aOrden);
}

export async function todasLasOrdenes() {
  const { data } = await http.get('/orders');
  return data.map(aOrden);
}

export async function obtenerOrden(id) {
  const { data } = await http.get(`/orders/${id}`);
  return aOrden(data);
}

/* Reintenta el cobro de una orden RECHAZADA propia. */
export async function reintentarPago(id) {
  const { data } = await http.post(`/orders/${id}/reintentar-pago`);
  return aOrden(data);
}

/* Solo ADMIN. */
export async function cambiarEstadoOrden(id, estado) {
  const { data } = await http.patch(`/orders/${id}/estado`, { estado: estadoParaApi(estado) });
  return aOrden(data);
}
