# Sistema de Inventario — Proyecto completo

Implementación funcional del sistema descrito en el documento de diseño:
API en Node.js + PostgreSQL, panel de administrador y app móvil (PWA) para
los 2 empleados, todo corriendo con Docker en tu propio servidor privado.

## Estructura del proyecto

```
inventario-system/
├── backend/          API (Node.js/Express) + esquema de PostgreSQL
├── frontend/          App web/PWA (Next.js) — empleado y administrador
├── docker-compose.yml
├── Caddyfile          Proxy con HTTPS automático
└── .env.example
```

## Qué incluye esta primera versión

- Login con usuario/contraseña y control de **dispositivos autorizados**
  (un celular nuevo queda "pendiente" hasta que el administrador lo autoriza).
- Vista de empleado: buscar producto, escanear código de barras con la
  cámara, retirar o devolver stock. El stock final siempre lo calcula el
  servidor (el empleado nunca lo escribe a mano).
- Panel de administrador: resumen (productos, stock total, stock bajo),
  CRUD de productos, historial de movimientos, gestión de usuarios y
  autorización de dispositivos.
- Base de datos PostgreSQL aislada del exterior; solo la API puede
  conectarse a ella.
- Instalable como PWA en Android/iPhone desde el navegador (sin pasar por
  App Store/Google Play), tal como recomienda el documento de diseño.

Queda para una siguiente fase (como ya anticipa el informe): operación
offline con sincronización, reportes/exportación a Excel y alertas
automáticas de stock bajo.

---

## 1. Requisitos previos

- Un servidor privado (VPS o físico) con **Ubuntu 22.04 o superior**.
- Un **dominio** (por ejemplo `inventario.tuempresa.cl`) con un registro
  DNS tipo A apuntando a la IP pública del servidor. Es necesario para que
  Caddy pueda emitir el certificado HTTPS automáticamente.
- Acceso por SSH al servidor.

## 2. Instalar Docker en el servidor

Conéctate por SSH y ejecuta:

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
```

Cierra sesión y vuelve a entrar para que el cambio de grupo tome efecto.
Verifica con `docker --version` y `docker compose version`.

## 3. Subir el proyecto al servidor

Desde tu computador, con el proyecto ya descargado/descomprimido:

```bash
scp -r inventario-system usuario@IP_DEL_SERVIDOR:/home/usuario/
```

(o usa `rsync -avz inventario-system/ usuario@IP:/home/usuario/inventario-system/`
si vas a repetir la subida más adelante; también puedes usar Git si prefieres
mantener un repositorio).

## 4. Configurar variables de entorno

En el servidor, dentro de la carpeta del proyecto:

```bash
cd inventario-system
cp .env.example .env
nano .env
```

Completa:

- `DB_PASSWORD`: una contraseña segura para PostgreSQL.
- `JWT_SECRET`: un valor largo y aleatorio. Puedes generarlo con
  `openssl rand -base64 48`.
- `NEXT_PUBLIC_API_URL`: `https://tu-dominio.cl/api` (con tu dominio real).

## 5. Configurar el dominio en Caddy

Edita `Caddyfile` y reemplaza `tu-dominio.cl` por tu dominio real (debe
coincidir con el DNS apuntando al servidor):

```bash
nano Caddyfile
```

## 6. Levantar el sistema

```bash
docker compose up -d --build
```

Esto construye y levanta 4 contenedores: `db` (PostgreSQL), `backend`
(API), `frontend` (Next.js) y `caddy` (proxy + HTTPS). La primera vez que
se crea el volumen de la base de datos, Postgres ejecuta automáticamente
`backend/migrations/001_init.sql`, creando todas las tablas.

Verifica que todo esté corriendo:

```bash
docker compose ps
docker compose logs -f
```

En 1-2 minutos, `https://tu-dominio.cl` debería mostrar la pantalla de
login (Caddy emite el certificado HTTPS automáticamente en el primer
acceso).

## 7. Crear el usuario administrador

```bash
docker compose exec backend node scripts/create-admin.js admin "una-clave-segura" "Nombre del Administrador"
```

Con ese usuario y contraseña ya puedes entrar desde el computador en
`https://tu-dominio.cl`.

## 8. Configurar el computador del administrador

Simplemente abre `https://tu-dominio.cl` en el navegador y entra con el
usuario creado en el paso anterior. Como es la primera vez que ese
"dispositivo" (el navegador del computador admin) inicia sesión con rol
`admin`, queda **autorizado automáticamente**.

## 9. Configurar los celulares de los empleados

1. Desde el panel admin, en **Usuarios**, crea un usuario con rol
   `empleado` para cada trabajador.
2. En el celular, cada empleado abre `https://tu-dominio.cl` en Chrome
   (Android) o Safari (iPhone) e inicia sesión con su usuario.
3. **El primer intento de login será rechazado** con el mensaje
   "dispositivo pendiente de autorización" — esto es intencional: registra
   el dispositivo pero no lo deja operar todavía.
4. El administrador va a **Dispositivos** en el panel y presiona
   "Autorizar" junto al dispositivo recién registrado.
5. El empleado vuelve a iniciar sesión; ahora sí entrará.
6. Para instalar la app en la pantalla de inicio: en Android, menú ⋮ →
   "Agregar a pantalla de inicio"; en iPhone, botón compartir → "Agregar a
   pantalla de inicio". Así queda como una app normal, sin pasar por App
   Store/Google Play.

## 10. Cargar los productos iniciales

Desde el panel admin → **Productos** → "+ Nuevo producto", puedes cargar
el catálogo inicial (nombre, código de barras si lo tienen, stock inicial
y stock mínimo). También puedes automatizar la carga masiva más adelante
con un pequeño script que inserte contra la tabla `products` si el
catálogo ya existe en una planilla.

## 11. Mantenimiento

**Actualizar el código** (tras subir cambios nuevos al servidor):

```bash
docker compose up -d --build
```

**Backup de la base de datos:**

```bash
docker compose exec db pg_dump -U inventario inventario > backup_$(date +%F).sql
```

Guarda estos backups fuera del servidor (otro disco, almacenamiento en la
nube, etc.) de forma periódica.

**Restaurar un backup:**

```bash
cat backup_2026-09-12.sql | docker compose exec -T db psql -U inventario inventario
```

**Ver logs de un servicio específico:**

```bash
docker compose logs -f backend
docker compose logs -f frontend
```

**Aplicar nuevas migraciones (cambios en la base de datos):**

`docker compose up -d --build` solo actualiza el código de la app; los
archivos en `backend/migrations/` solo se ejecutan solos la primerísima
vez que se crea el volumen de la base de datos. Si subes una versión que
agrega un archivo nuevo en `backend/migrations/` (por ejemplo, al agregar
el campo de variante de producto), después de actualizar el código corre:

```bash
# 1) Revisa que no haya productos duplicados por nombre antes de migrar
docker compose exec backend node scripts/find-duplicates.js

# 2) Si el paso anterior no encontró nada, aplica las migraciones pendientes
docker compose exec backend npm run migrate
```

Es seguro correr `npm run migrate` varias veces: cada migración solo hace
cambios si todavía no se aplicaron.

## 12. Notas de seguridad

- PostgreSQL **no** expone su puerto al exterior; solo el contenedor
  `backend` puede alcanzarlo dentro de la red interna de Docker.
- Cambia `JWT_SECRET` y `DB_PASSWORD` por valores únicos antes de usar el
  sistema en producción (nunca dejes los del `.env.example`).
- El sistema de dispositivos autorizados evita que alguien fuera de la
  empresa pueda operar el inventario aunque conozca una contraseña
  filtrada, salvo que también controle un dispositivo ya autorizado —
  por eso conviene revocar el acceso desde **Dispositivos** si un celular
  se pierde o un empleado deja la empresa (además de desactivar su
  usuario en **Usuarios**).
- Haz backups periódicos de la base de datos (ver punto 11).

---

## Desarrollo local (opcional)

Si quieres probar cambios en tu propio computador antes de subirlos al
servidor:

```bash
cp .env.example .env      # ajusta NEXT_PUBLIC_API_URL=http://localhost:4000/api
docker compose up -d --build
```

Y accede a `http://localhost:3000` (frontend) y `http://localhost:4000/health`
(para verificar que la API responde). En este modo local no hay HTTPS ni
dominio: Caddy seguirá intentando emitir un certificado y fallará, lo cual
es normal — puedes ignorar ese contenedor y acceder directo a
`frontend`/`backend` mientras desarrollas, o comentar el servicio `caddy`
en `docker-compose.yml` temporalmente.
