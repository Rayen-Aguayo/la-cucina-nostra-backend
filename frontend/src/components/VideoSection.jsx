/* Video embebido (HTML5 <video>). Coloca tu archivo en public/video/la-cucina-nostra.mp4. */
export default function VideoSection() {
  return (
    <figure className="mt-4 mb-0">
      <video controls preload="metadata" poster="/img/about.jpg" className="w-100 rounded-4 shadow-sm" aria-label="Video de presentación de La Cucina Nostra">
        <source src="/video/la-cucina-nostra.mp4" type="video/mp4" />
        Tu navegador no admite video HTML5.
      </video>
      <figcaption className="small text-muted text-center mt-2">Así preparamos nuestras recetas en el horno de leña.</figcaption>
    </figure>
  );
}
