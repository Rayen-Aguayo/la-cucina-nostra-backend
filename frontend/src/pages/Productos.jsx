import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MenuSection from '../components/MenuSection.jsx';
import { useTienda } from '../components/TiendaLayout.jsx';
import { CATEGORIAS } from '../data/db.js';
import { useCatalogo } from '../context/CatalogoContext.jsx';

/* Vista "Productos": todos los platos, con pestañas y búsqueda (?q=texto). */
export default function Productos() {
  const { productos, cargando, error, recargar } = useCatalogo();
  const [categoria, setCategoria] = useState('Todos');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { agregarProducto, verDetalle } = useTienda();

  if (error) {
    return (
      <div className="text-center py-5" role="alert">
        <p className="text-danger">{error}</p>
        <button type="button" className="btn lcn-btn-primary" onClick={recargar}>Reintentar</button>
      </div>
    );
  }
  if (cargando) return <p className="text-center py-5" role="status">Cargando el menú…</p>;

  return (
    <MenuSection
      productos={productos} categorias={['Todos', ...CATEGORIAS]} categoria={categoria}
      busqueda={params.get('q') ?? ''} titulo="Productos" subtitulo="Todo nuestro menú"
      onCategoria={(c) => { setCategoria(c); if (params.get('q')) navigate('/productos'); }}
      onLimpiar={() => navigate('/productos')}
      onAgregar={agregarProducto} onVerDetalle={verDetalle}
    />
  );
}
