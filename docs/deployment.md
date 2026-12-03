# Despliegue en FeatherPanel/Pterodactyl

## Parámetros del servidor

- Imagen: Node.js 22 LTS o una imagen compatible con Node `>=22.12.0`.
- Comando de instalación: `npm ci`.
- Comando de arranque: `npm start`.
- Directorio de trabajo: raíz del repositorio.
- Disco persistente: conservar `databases/` mientras exista el puente JSON y `BACKUP_STORAGE_DIR` si se usa el comando de backups.
- FFmpeg: instalarlo en la imagen o seleccionar una imagen que ya lo incluya.

También se incluye un `Dockerfile` reproducible basado en `node:22-bookworm-slim`; instala FFmpeg y las bibliotecas nativas que necesita Canvas, ejecuta `npm ci` y arranca como usuario no root. En FeatherPanel/Pterodactyl se puede usar esa imagen o trasladar sus paquetes del sistema a la imagen Node elegida.

También se incluye `docker-compose.staging.yml` para probar el contenedor junto con MariaDB. Copiar `.env.example` a `.env`, completar las credenciales (incluyendo `DB_ROOT_PASSWORD`), configurar `DISCORD_TOKEN` y ejecutar `docker compose -f docker-compose.staging.yml up --build`. El servicio del bot espera el healthcheck de MariaDB y conserva datos y backups en volúmenes nombrados.

La integración local efímera con MariaDB 10.11 ya fue comprobada con el esquema, los nueve stores del runtime, un dump/restore y una migración JSON con fixture real. También se verificó que un arranque inválido sin token cierre el pool y termine con error, sin dejar el proceso colgado. Aún queda ejecutar el staging completo con Docker/FeatherPanel y Discord antes de declarar producción.

El workflow `.github/workflows/ci.yml` ejecuta la instalación, los tests y la auditoría de dependencias en cada push y pull request hacia `main`.

La suite local fue ejecutada también con Node `22.12.0`, la versión objetivo del contenedor; pasó la auditoría de imports, secretos, pruebas core y carga completa del runtime.

## Variables

Crear las variables de `.env.example` en el panel. `DISCORD_TOKEN` es obligatoria. No subir `.env`, tokens, cookies ni claves API como archivos del repositorio.

Antes de arrancar un staging se puede validar el entorno con `npm run validate:config`. La comprobación exige token y FFmpeg; para una revisión local sin credenciales ni FFmpeg se puede usar `npm run validate:config -- --allow-missing-token --allow-missing-ffmpeg`. Si se usa MariaDB, también exige `DB_HOST`, `DB_NAME`, `DB_USER` y `DB_PASSWORD`.

`npm start` ejecuta esta validación automáticamente antes de cargar el runtime; un panel no iniciará el bot parcialmente si falta una variable obligatoria o FFmpeg.

Para bloquear explícitamente una configuración no apta para producción, ejecutar `npm run validate:config -- --production`. El modo también se activa automáticamente cuando `NODE_ENV=production`; rechaza el backend JSON y valores numéricos inválidos, pero no sustituye la prueba real contra Discord, MariaDB y FFmpeg.

## Orden recomendado

1. Crear el servidor con Node 22 y FFmpeg.
2. Conectar el repositorio y ejecutar `npm ci`.
3. Configurar el token y habilitar los intents privilegiados necesarios en Discord Developer Portal.
4. Arrancar en staging y probar mensajes, permisos, música, radio, tickets y persistencia.
5. Configurar reinicio automático del panel y revisar logs.
6. Para probar MariaDB, ejecutar `database/schema.sql`, configurar `STORAGE_BACKEND=mariadb`, validar la conexión y usar `npm run migrate:json` una sola vez sobre una copia respaldada.
   Antes de conectar una base, `npm run migrate:json:dry` valida y cuenta los registros JSON que se migrarían sin escribir nada.
   Para una prueba aislada se puede apuntar el migrador a otra raíz con `MIGRATION_DATA_ROOT=/ruta/de/prueba npm run migrate:json:dry`.
7. Pasar a producción solo después de completar MariaDB, backups y la auditoría de dependencias.

## Backup y recuperación MariaDB

Con las variables `DB_*` cargadas en el entorno del panel:

```bash
BACKUP_DIR=/ruta/persistente/backups ./scripts/backup-mariadb.sh
./scripts/restore-mariadb.sh /ruta/persistente/backups/titanesmc-YYYYMMDDTHHMMSSZ.sql
```

El backup usa `mariadb-dump --single-transaction`, se guarda con permisos `0600` y debe copiarse fuera del servidor. La restauración es una operación explícita: probarla primero en una base de staging y validar el bot antes de usarla sobre producción.

El proceso registra eventos críticos en formato JSON (rechazos de arranque, errores no controlados y apagado) para que el panel pueda recogerlos sin depender de archivos locales. `SIGTERM` y `SIGINT` cierran la conexión de Discord y el pool MariaDB antes de salir.

No se incluye un despliegue automático ni se solicita el token desde este repositorio. Si se habilitan backups, configurar `BACKUP_STORAGE_DIR` en un volumen persistente y restringir su acceso al usuario del bot.
