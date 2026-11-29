# Publicar La Cucina Nostra en AWS (paso a paso)

**Arquitectura final**
```
Navegador ──HTTPS──► CloudFront (https://dXXXX.cloudfront.net)
                       ├── /        ► S3          (React: carpeta dist)
                       └── /api/*   ► EC2 :8080   (Spring Boot) ──► RDS MySQL
```
Una sola dirección para todo: el frontend llama a `/api/...` y no hay problemas de CORS ni de HTTPS.

> Los nombres de pantallas de la consola de AWS cambian de vez en cuando; si algo no coincide, busca el servicio por nombre en la barra de búsqueda.

---
## 0. Antes de empezar
1. Crea la cuenta de AWS y activa **MFA** en el usuario raíz (Security credentials).
2. **Billing → Budgets → Create budget** (monto: 5 USD, con aviso por correo). Es tu protección contra cobros sorpresa.
3. Elige **una región** y úsala siempre (arriba a la derecha). `sa-east-1` (São Paulo) está cerca de Chile; `us-east-1` suele ser más barata. CloudFront y S3 funcionan igual.
4. Anota en un archivo local (no en GitHub): contraseña de RDS, JWT_SECRET.

## 1. Grupos de seguridad (los "firewalls")
En **EC2 → Security Groups** crea dos:

| Nombre | Reglas de entrada (Inbound) |
|---|---|
| `lcn-ec2-sg` | SSH **22** desde *My IP* · TCP **8080** desde el prefijo de lista `com.amazonaws.global.cloudfront.origin-facing` (solo CloudFront puede llegar a tu API) |
| `lcn-rds-sg` | MySQL **3306** con origen = el grupo `lcn-ec2-sg` (solo tu servidor puede llegar a la base) |

Si CloudFront no logra conectarse más adelante, abre 8080 a `0.0.0.0/0` **solo para probar** y luego vuelve a cerrarlo.

## 2. Base de datos (RDS)
1. **RDS → Create database → Standard create → MySQL 8.0**.
2. Plantilla *Free tier* o *Dev/Test*. Instancia pequeña (`db.t3.micro` o `db.t4g.micro`). Almacenamiento 20 GB.
3. Identificador `lcn-db`, usuario `admin`, contraseña fuerte (guárdala).
4. **Public access: No**. Security group: `lcn-rds-sg`.
5. Espera a que diga *Available* y copia el **Endpoint** (lo usarás en `DB_URL`).
No hace falta crear las bases a mano: las URL llevan `createDatabaseIfNotExist=true`.

## 3. Servidor para el backend (EC2)
1. **EC2 → Launch instance**: Amazon Linux 2023, tipo `t3.micro` (solo la API principal) o `t3.small` (2 GB, caben los 3 servicios). Crea un *key pair* (.pem) y guárdalo.
2. Security group: `lcn-ec2-sg`. Lanza.
3. Copia el **Public IPv4 DNS** (algo como `ec2-1-2-3-4.sa-east-1.compute.amazonaws.com`).

### Preparar el servidor
```bash
ssh -i clave.pem ec2-user@TU-DNS-PUBLICO
sudo dnf install -y java-21-amazon-corretto-headless
sudo useradd -r -s /sbin/nologin lcn
sudo mkdir -p /opt/lcn /etc/lcn && sudo chown lcn:lcn /opt/lcn
exit
```

### Compilar y subir el .jar (desde tu computador)
```bash
cd lcn-backend
mvn clean package -DskipTests
scp -i clave.pem target/la-cucina-nostra-api-1.0.0.jar ec2-user@TU-DNS-PUBLICO:/tmp/
scp -i clave.pem ../deploy-aws/lcn-api.service ../deploy-aws/lcn-api.env.example ec2-user@TU-DNS-PUBLICO:/tmp/
```

### Dejarlo corriendo (en el servidor)
```bash
ssh -i clave.pem ec2-user@TU-DNS-PUBLICO
sudo mv /tmp/la-cucina-nostra-api-1.0.0.jar /opt/lcn/ && sudo chown lcn:lcn /opt/lcn/*.jar
sudo mv /tmp/lcn-api.env.example /etc/lcn/lcn-api.env
sudo nano /etc/lcn/lcn-api.env         # completa DB_URL, DB_PASSWORD, JWT_SECRET, CORS
sudo chmod 600 /etc/lcn/lcn-api.env
sudo mv /tmp/lcn-api.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now lcn-api
sudo journalctl -u lcn-api -f           # ver el log (Ctrl+C para salir). Debe decir "Started ..." y cargar los datos iniciales
```
Prueba desde el servidor: `curl http://localhost:8080/api/products` debe devolver el menú en JSON.

**Otros servicios (opcional):** repite con `lcn-productos-service-1.0.0.jar` (puerto 8081, base `lcn_productos`) y `ms-recetas-1.0.0.jar` (puerto 8082, base `lcn_recetas`), copiando el `.service` y el `.env` y cambiando nombres, puerto y base. Usa el **mismo** `JWT_SECRET`. Ojo: la aplicación hoy solo llama a la API principal.

## 4. Frontend (S3)
1. **S3 → Create bucket** (nombre único, ej. `lcn-frontend-tunombre`). Deja *Block all public access* **activado** (CloudFront accederá por dentro).
2. En tu computador, en la carpeta del frontend:
   ```bash
   copy ..\deploy-aws\frontend.env.production .env.production     # Mac/Linux: cp
   npm install
   npm run build
   ```
3. Sube **el contenido** de `dist/` al bucket (consola: *Upload* → arrastrar los archivos y carpetas de dentro de `dist`).
   Con AWS CLI: `aws s3 sync dist/ s3://lcn-frontend-tunombre --delete`

## 5. CloudFront (une todo bajo HTTPS)
**CloudFront → Create distribution**
1. **Origin 1 (S3)**: tu bucket → *Origin access: Origin access control (OAC)* → crear. Cuando termine, CloudFront te muestra una política: **cópiala y pégala** en *S3 → bucket → Permissions → Bucket policy*.
2. **Default root object**: `index.html`.
3. **Comportamiento por defecto (S3)**: *Redirect HTTP to HTTPS*; cache policy `CachingOptimized`.
   - En *Function associations → Viewer request* asocia una **CloudFront Function** con el código de `cloudfront-spa-rewrite.js` (se crea en *CloudFront → Functions*; recuerda *Publish*).
4. **Origin 2 (tu API)**: *Origin domain* = el Public DNS de tu EC2 · *Protocol*: HTTP only · *HTTP port*: **8080**.
5. **Nuevo comportamiento (Behavior)** con *Path pattern* `/api/*`:
   - Origin: el EC2.
   - *Viewer protocol policy*: Redirect HTTP to HTTPS.
   - *Allowed HTTP methods*: **GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE**.
   - *Cache policy*: **CachingDisabled**.
   - *Origin request policy*: **AllViewerExceptHostHeader** (esto hace que la cabecera `Authorization` del JWT llegue a tu API).
6. Crea la distribución; espera a *Deployed* (unos minutos). Tu sitio queda en `https://dXXXX.cloudfront.net`.
7. Vuelve al servidor, pon esa dirección en `CORS_ALLOWED_ORIGINS` y reinicia: `sudo systemctl restart lcn-api`.

## 6. Probar
- Abre `https://dXXXX.cloudfront.net` → debe verse el menú.
- Regístrate, inicia sesión, recarga la página (la sesión debe mantenerse), compra, entra a `/LaCucinaNostraAdmin` con `admin@lacucinanostra.cl`.
- Swagger no se expone por `/api/*`; si lo quieres ver, entra por SSH con túnel: `ssh -i clave.pem -L 8080:localhost:8080 ec2-user@TU-DNS` y abre `http://localhost:8080/swagger-ui.html`.

## 7. Cuando cambies código
- **Frontend**: `npm run build` → subir `dist/` a S3 → en CloudFront, *Invalidations → Create* con la ruta `/*`.
- **Backend**: compilar, `scp` del nuevo .jar a `/opt/lcn/` y `sudo systemctl restart lcn-api`.

## 8. Problemas típicos
| Síntoma | Causa probable |
|---|---|
| El sitio abre pero el menú no carga | CloudFront no llega al EC2: revisa el SG (8080), que el servicio esté activo (`systemctl status lcn-api`) y que el origen sea *HTTP only* puerto 8080 |
| Login responde 401/403 sin razón | Falta reenviar `Authorization`: origin request policy `AllViewerExceptHostHeader` en `/api/*` |
| Al recargar `/mi-cuenta` sale error XML | Falta la CloudFront Function de reescritura en el comportamiento por defecto |
| La API no arranca (`journalctl`) | `DB_URL`/clave de RDS mal escritos, o `lcn-rds-sg` no permite al `lcn-ec2-sg` |
| Todo funcionaba y ahora no | ¿Cambió la IP/DNS del EC2 tras apagarlo? Usa una *Elastic IP* o actualiza el origen de CloudFront |

## 9. Para no gastar de más
- **Apaga** (Stop) el EC2 y el RDS cuando no los uses (RDS se reinicia solo a los 7 días).
- Al terminar el curso, **borra**: distribución de CloudFront, bucket S3, EC2, RDS (sin snapshot final si no lo necesitas) y las Elastic IP.
- Revisa *Billing → Cost Explorer* cada pocos días.
- Nunca subas a GitHub: el `.pem`, el `.env` ni el `JWT_SECRET`.
