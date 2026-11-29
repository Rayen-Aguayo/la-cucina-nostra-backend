import OfertasSection from '../components/OfertasSection.jsx';
import PaginaPanel from '../components/PaginaPanel.jsx';
import { useTienda } from '../components/TiendaLayout.jsx';
import { useCatalogo } from '../context/CatalogoContext.jsx';

export default function Ofertas() {
  const { ofertas, cargando, error } = useCatalogo();
  const { agregarProducto, verDetalle } = useTienda();

  if (cargando) return <PaginaPanel subtitulo="Aprovecha" titulo="Ofertas"><p className="text-center mb-0" role="status">Cargando ofertas…</p></PaginaPanel>;
  if (error) return <PaginaPanel subtitulo="Aprovecha" titulo="Ofertas"><p className="text-center text-danger mb-0" role="alert">{error}</p></PaginaPanel>;
  if (ofertas.length === 0) {
    return (
      <PaginaPanel subtitulo="Aprovecha" titulo="Ofertas">
        <p className="text-center mb-0">Por ahora no hay ofertas vigentes. ¡Vuelve pronto!</p>
      </PaginaPanel>
    );
  }
  return <OfertasSection productos={ofertas} onAgregar={agregarProducto} onVerDetalle={verDetalle} />;
}
