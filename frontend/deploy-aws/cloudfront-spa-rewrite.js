// CloudFront Function (tipo: viewer request) -> asociar SOLO al comportamiento por defecto (el de S3).
// Hace que /mi-cuenta, /productos/3, etc. sirvan index.html (React Router decide qué pantalla mostrar).
// Es mejor que usar "Custom error responses": esas afectan TAMBIÉN a /api y convertirían un 404 o 403
// de tu API en una página HTML con código 200.
function handler(event) {
  var request = event.request;
  var ultimo = request.uri.split('/').pop();
  if (ultimo.indexOf('.') === -1) {
    request.uri = '/index.html';
  }
  return request;
}
