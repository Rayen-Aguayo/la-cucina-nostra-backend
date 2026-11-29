# Publicar en AWS Academy · Learner Lab (adaptación de GUIA_AWS.md)

Sigue **GUIA_AWS.md** (misma arquitectura: S3 + CloudFront + EC2 + RDS). Esta hoja solo cambia lo que es distinto en el Learner Lab.

## Diferencias importantes
| Tema | En el Learner Lab |
|---|---|
| Acceso | Botón **Start Lab** → espera a que el punto junto a "AWS" pase de rojo a **verde** (la primera vez tarda unos minutos) → clic en **AWS** para abrir la consola |
| Región | **Solo `us-east-1` (N. Virginia) y `us-west-2`**. Usa siempre `us-east-1` |
| Dinero | Presupuesto de **50 USD** (lo ves arriba: "Used $0 of $50"). No hay tarjeta, pero si se acaba pierdes el laboratorio |
| Sesión | El temporizador (ej. 04:00) termina la sesión: tus recursos se conservan, pero **EC2 y RDS pueden quedar detenidos**. Al volver, Start Lab y enciéndelos |
| IAM | No puedes crear usuarios ni roles. Usa los que ya existen: **LabRole** y **LabInstanceProfile** |
| Clave SSH | Ya existe el key pair **`vockey`** (descargas el .pem en *AWS Details → Download PEM*) |
| Presupuesto de AWS Budgets | No hace falta: el contador "Used $X of $50" cumple esa función |

## Cambios paso a paso
**Paso 0:** omite crear cuenta, MFA y Budgets. Haz *Start Lab*, abre la consola y comprueba que la región (arriba a la derecha) diga **N. Virginia**.

**Paso 1 (grupos de seguridad):** igual que en la guía. En `lcn-ec2-sg` abre SSH (22) a `0.0.0.0/0` si vas a conectarte con el botón *Connect* del navegador (ese acceso no sale de tu IP). El resto igual.

**Paso 2 (RDS):** igual. Elige una instancia pequeña (`db.t3.micro`); si la consola rechaza una opción, es una restricción del laboratorio: baja el tamaño. **Public access: No.**

**Paso 3 (EC2):**
- Key pair: **`vockey`**.
- *Advanced details → IAM instance profile*: **`LabInstanceProfile`** (permite que el servidor lea archivos de tu S3 sin claves).
- Tipo `t3.small`. Después de crearla, asígnale una **Elastic IP** (EC2 → Elastic IPs → Allocate → Associate), para que su dirección **no cambie** cuando se apague y se encienda.

**Subir el .jar sin SSH ni scp (lo más fácil en Windows):**
1. Crea un bucket S3 `lcn-deploy-tunombre` y súbele `la-cucina-nostra-api-1.0.0.jar` (arrastrar y soltar).
2. EC2 → tu instancia → **Connect → EC2 Instance Connect → Connect** (terminal en el navegador).
3. Ahí:
   ```bash
   sudo dnf install -y java-21-amazon-corretto-headless
   sudo useradd -r -s /sbin/nologin lcn
   sudo mkdir -p /opt/lcn /etc/lcn
   sudo aws s3 cp s3://lcn-deploy-tunombre/la-cucina-nostra-api-1.0.0.jar /opt/lcn/
   sudo chown -R lcn:lcn /opt/lcn
   sudo nano /etc/lcn/lcn-api.env        # pega el contenido de lcn-api.env.example y completa
   sudo chmod 600 /etc/lcn/lcn-api.env
   sudo nano /etc/systemd/system/lcn-api.service   # pega el contenido de lcn-api.service
   sudo systemctl daemon-reload && sudo systemctl enable --now lcn-api
   sudo journalctl -u lcn-api -f
   ```
   (Si `aws s3 cp` da "Unable to locate credentials", la instancia no tiene `LabInstanceProfile`: EC2 → Actions → Security → Modify IAM role.)

**Paso 4 (frontend en S3):** igual (bucket distinto al del .jar, ej. `lcn-frontend-tunombre`).

**Paso 5 (CloudFront):** igual. Si al crear el *Origin access control* el laboratorio te da un error de permisos, usa este plan B:
1. En el bucket del frontend: *Properties → Static website hosting → Enable* (index document `index.html`) y *Permissions → Block public access → desactivar*, más una bucket policy de lectura pública (`s3:GetObject` para `*`).
2. En CloudFront, el origen S3 pasa a ser el **endpoint del sitio web** del bucket (aparece en Static website hosting), con protocolo **HTTP only**.
Es menos seguro (el bucket queda público), pero para un trabajo de clases funciona.

## Cada vez que vuelvas al laboratorio
1. **Start Lab** → espera al punto verde.
2. EC2: *Start instance* (con Elastic IP la dirección es la misma y el servicio arranca solo porque quedó con `enable`).
3. RDS: *Actions → Start* si aparece detenida.
4. Prueba `https://dXXXX.cloudfront.net`.

## Cuidar los 50 USD
- Al terminar de trabajar: **Stop** del EC2 y del RDS (End Lab no siempre los apaga a tiempo).
- Una Elastic IP **sin usar** cobra: libérala si borras la instancia.
- Mira el contador "Used $X of $50" cada vez que entres.
- Al final del curso borra CloudFront, S3, EC2, RDS y la Elastic IP.
