# Despliegue en FeatherPanel/Pterodactyl

## Parámetros del servidor

- Imagen: Node.js 22 LTS o una imagen compatible con Node `>=22.12.0`.
- Comando de instalación: `npm ci`.
- Comando de arranque: `npm start`.
- Directorio de trabajo: raíz del repositorio.
- Disco persistente: conservar `databases/` mientras exista el puente JSON.
- FFmpeg: instalarlo en la imagen o seleccionar una imagen que ya lo incluya.

## Variables

Crear las variables de `.env.example` en el panel. `DISCORD_TOKEN` es obligatoria. No subir `.env`, tokens, cookies ni claves API como archivos del repositorio.

## Orden recomendado

1. Crear el servidor con Node 22 y FFmpeg.
2. Conectar el repositorio y ejecutar `npm ci`.
3. Configurar el token y habilitar los intents privilegiados necesarios en Discord Developer Portal.
4. Arrancar en staging y probar mensajes, permisos, música, radio, tickets y persistencia.
5. Configurar reinicio automático del panel y revisar logs.
6. Para probar MariaDB, ejecutar `database/schema.sql`, configurar `STORAGE_BACKEND=mariadb`, validar la conexión y usar `npm run migrate:json` una sola vez sobre una copia respaldada.
7. Pasar a producción solo después de completar MariaDB, backups y la auditoría de dependencias.

El proceso registra eventos críticos en formato JSON (rechazos de arranque, errores no controlados y apagado) para que el panel pueda recogerlos sin depender de archivos locales. `SIGTERM` y `SIGINT` cierran la conexión de Discord y el pool MariaDB antes de salir.

No se incluye un despliegue automático ni se solicita el token desde este repositorio.
