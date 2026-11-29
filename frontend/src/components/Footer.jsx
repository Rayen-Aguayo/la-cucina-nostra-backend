import { Link } from 'react-router-dom';

/* Datos de ejemplo del local: reemplázalos por los reales. */
const LOCAL = {
  direccion: 'Av. Italia 1234, Providencia, Santiago',
  telefono: '+56 2 2345 6789',
  email: 'contacto@lacucinanostra.cl',
  horario: 'Lunes a domingo · 12:00 a 23:00 h'
};

const ENLACES = [
  ['/', 'Inicio'], ['/productos', 'Productos'], ['/categorias', 'Categorías'], ['/ofertas', 'Ofertas'],
  ['/nosotros', 'Nosotros'], ['/blog', 'Blog'], ['/contacto', 'Contacto']
];

/* Pie de página informativo: contacto, horario, enlaces del sitio y redes. */
export default function Footer() {
  return (
    <footer className="lcn-footer py-4">
      <div className="container">
        <div className="row gy-4">
          <div className="col-12 col-md-4">
            <h2 className="h6 text-uppercase">La Cucina Nostra</h2>
            <p className="small mb-0">Cocina italiana de familia: pastas, pizzas y salsas preparadas con ingredientes frescos.</p>
          </div>

          <div className="col-6 col-md-3">
            <h2 className="h6 text-uppercase">Navega</h2>
            <ul className="list-unstyled small mb-0">
              {ENLACES.map(([ruta, texto]) => (
                <li key={ruta}><Link to={ruta} className="text-white text-decoration-none">{texto}</Link></li>
              ))}
            </ul>
          </div>

          <div className="col-6 col-md-5">
            <h2 className="h6 text-uppercase">Contacto</h2>
            <address className="small mb-2">
              <i className="bi bi-geo-alt" aria-hidden="true" /> {LOCAL.direccion}<br />
              <i className="bi bi-telephone" aria-hidden="true" /> <a href={`tel:${LOCAL.telefono.replace(/\s/g, '')}`} className="text-white">{LOCAL.telefono}</a><br />
              <i className="bi bi-envelope" aria-hidden="true" /> <a href={`mailto:${LOCAL.email}`} className="text-white">{LOCAL.email}</a><br />
              <i className="bi bi-clock" aria-hidden="true" /> {LOCAL.horario}
            </address>
            <div className="d-flex gap-3 fs-5">
              <a href="https://www.instagram.com/" className="text-white" aria-label="Instagram" target="_blank" rel="noopener noreferrer"><i className="bi bi-instagram" aria-hidden="true" /></a>
              <a href="https://www.facebook.com/" className="text-white" aria-label="Facebook" target="_blank" rel="noopener noreferrer"><i className="bi bi-facebook" aria-hidden="true" /></a>
              <a href="https://wa.me/56223456789" className="text-white" aria-label="WhatsApp" target="_blank" rel="noopener noreferrer"><i className="bi bi-whatsapp" aria-hidden="true" /></a>
            </div>
          </div>
        </div>

        <hr className="border-light opacity-25" />
        <p className="mb-0 text-center small">
          © {new Date().getFullYear()} <strong>Restaurante La Cucina Nostra</strong> · Todos los derechos reservados
        </p>
      </div>
    </footer>
  );
}
