import { http } from './api.js';
import { aProducto } from './adaptadores.js';

export async function listarProductos() {
  const { data } = await http.get('/products');
  return data.map(aProducto);
}

export async function obtenerProducto(id) {
  const { data } = await http.get(`/products/${id}`);
  return aProducto(data);
}

/* Solo ADMIN (el backend responde 403 a cualquier otro rol). */
const cuerpo = (p) => ({
  nombre: p.nombre, categoria: p.categoria, ingredientes: p.ingredientes,
  precio: Number(p.precio), precioOferta: p.precioOferta == null || p.precioOferta === '' ? null : Number(p.precioOferta),
  imagen: p.imagen ?? '', descripcion: p.descripcion ?? '', porcion: p.porcion ?? '',
  tiempo: p.tiempo == null || p.tiempo === '' ? null : Number(p.tiempo),
  calorias: p.calorias == null || p.calorias === '' ? null : Number(p.calorias),
  alergenos: p.alergenos ?? [], etiquetas: p.etiquetas ?? [], stock: Number(p.stock ?? 0)
});

export async function crearProducto(producto) {
  const { data } = await http.post('/products', cuerpo(producto));
  return aProducto(data);
}

export async function actualizarProducto(id, producto) {
  const { data } = await http.put(`/products/${id}`, cuerpo(producto));
  return aProducto(data);
}

export async function eliminarProducto(id) {
  await http.delete(`/products/${id}`);
}
