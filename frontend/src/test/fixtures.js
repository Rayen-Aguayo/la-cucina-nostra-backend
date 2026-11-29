import semilla from './productos-seed.json';

/* Catálogo de prueba: los mismos 16 platos que carga el backend, con la forma de la respuesta de GET /products. */
export const PRODUCTOS = semilla.map((p, i) => ({
  id: i + 1, precioOferta: null, imagen: '', descripcion: '', porcion: '', tiempo: null, calorias: null,
  alergenos: [], etiquetas: [], ...p
}));

export const USUARIO_CLIENTE = {
  id: 2, nombre: 'Ana Silva', email: 'ana@correo.cl', telefono: '', region: '', comuna: '', rol: 'cliente'
};

export const USUARIO_ADMIN = {
  id: 1, nombre: 'Administrador', email: 'admin@lacucinanostra.cl', telefono: '', region: '', comuna: '', rol: 'admin'
};

/* Orden tal como la entrega el servicio (ya adaptada: estado en minúsculas, items con `id`). */
export const crearOrdenPrueba = (extra = {}) => ({
  id: 7, numero: '2026112907', codigo: 'ORDER00007', fecha: '2026-11-29T12:00:00', estado: 'pagada', usuarioId: 2,
  cliente: { nombre: 'Ana', apellidos: 'Silva', email: 'ana@correo.cl' },
  direccion: { calle: 'Av. Italia 123', departamento: '', region: 'Región Metropolitana de Santiago', comuna: 'Providencia', indicaciones: '' },
  items: [{ id: 1, productoId: 1, nombre: 'Bruschetta tradicional', imagen: '', precio: 5500, cantidad: 2, subtotal: 11000 }],
  total: 11000,
  ...extra
});
