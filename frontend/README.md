# La Cucina Nostra · Frontend

React 19 + Vite + Bootstrap 5. Se conecta por REST al backend Spring Boot (JWT).

## Requisitos
- Node 20+
- Backend de La Cucina Nostra corriendo (por defecto en `http://localhost:8080`).
  Para el catálogo e inventario también puede usarse el microservicio de productos (ver README del backend).

## Ejecutar
```bash
npm install
copy .env.example .env      # Windows (en Mac/Linux: cp)
npm run dev                 # http://localhost:5173
npm test                    # pruebas unitarias (Vitest + Testing Library)
npm run test:coverage       # informe de cobertura
```

`.env`:
```
VITE_API_URL=http://localhost:8080/api
```

## Cómo se conecta al backend
| Pieza | Archivo | Qué hace |
|---|---|---|
| Cliente HTTP | `src/services/api.js` | Axios + `Authorization: Bearer`; ante un 401 renueva el token una vez con el refresh token y repite la petición; si no puede, cierra la sesión |
| Sesión | `src/context/AuthContext.jsx` | Guarda los tokens en `localStorage`; al recargar pide `GET /auth/me` para que **el servidor** confirme usuario y rol |
| Catálogo | `src/context/CatalogoContext.jsx` | `GET /products` una vez, compartido por toda la tienda (sin datos de respaldo locales) |
| Servicios | `src/services/*Service.js` | `auth`, `productos`, `ordenes`, `usuarios`, `mensajes` |
| Adaptadores | `src/services/adaptadores.js` | Traducen `ADMIN/CLIENTE`, `PAGADA/RECHAZADA` y `productoId` al formato de la interfaz |
| Carrito | `src/data/db.js` | Única persistencia local: el carrito (estado del cliente hasta pagar) |

### Restricciones de acceso (frontend)
- `RutaProtegida` espera a que `/auth/me` responda; sin sesión redirige a `/login`; con otro rol muestra "Acceso denegado".
- Rutas protegidas: `/mi-cuenta`, `/comprar`, `/pago-*` y el panel `/LaCucinaNostraAdmin` (solo `admin`).
- El rol **nunca** se lee del navegador: lo entrega el servidor. Aun así el backend vuelve a validar cada petición (403).

## Pruebas
Los servicios REST se simulan con `vi.mock` en `src/test/setup.js`; los datos de prueba están en `src/test/fixtures.js`.
La capa HTTP (`api.js`) se prueba con un adaptador falso de axios: cabecera Bearer, renovación en 401, cierre de sesión.

## Pendiente conocido
- **Pizza personalizada:** el backend solo vende platos del menú (`productoId`); armar pizza sigue funcionando en el carrito, pero el pago está bloqueado con un aviso hasta definir cómo modelarla en el servidor.
- **Video:** copiar el archivo a `public/video/la-cucina-nostra.mp4` (se muestra en "Nosotros").
- **Footer:** reemplazar los datos de ejemplo (dirección, teléfono, correo) en `src/components/Footer.jsx`.
