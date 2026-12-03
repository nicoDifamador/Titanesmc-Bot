# Auditoría de seguridad y producción

## Estado actual

- El token, claves de APIs, propietario, URLs públicas y canales de radio se leen desde `.env`; no se necesitan credenciales en el repositorio.
- El enlace de invitación generado usa `permissions=0` y no concede privilegios administrativos por defecto.
- El bloque de evaluación arbitraria (`eval`) del upstream fue retirado.
- La categoría `🔞 NSFW Commands` se conserva como referencia histórica, pero no se carga en el runtime de TitanesMC.
- El arranque sin `DISCORD_TOKEN` falla de forma explícita y no intenta autenticarse.
- `npm test` cubre imports, sintaxis, operaciones del store JSON, operaciones del store MariaDB con pool simulado y normalización del adaptador musical.
- El runtime registra rechazos/promesas no controladas, excepciones y apagado ordenado; los comandos asíncronos propagan sus errores al handler central.

## Riesgos pendientes antes de producción

1. `npm audit --omit=dev` todavía reporta 7 vulnerabilidades moderadas y 0 altas/críticas en la auditoría local actual. Las restantes pertenecen principalmente a paquetes legacy de imágenes/traducción y deben eliminarse o sustituirse antes de publicar.
2. `discord-giveaways@6` se mantiene porque la rama recomendada por npm (`5.1.1`) falla al cargar con Discord.js 14 (`Discord.Intents is not a constructor`). Sus dependencias transitivas `deepmerge-ts` y `serialize-javascript` están fijadas mediante `overrides` a versiones corregidas; queda pendiente migrar el sistema de sorteos a un manager propio o una alternativa compatible.
3. La compatibilidad Discord.js 12 → 14 todavía usa un puente temporal (`src/discord-compat.js`). Los comandos de música, radio y eventos deben migrarse a APIs nativas modernas y probarse con un servidor de staging.
4. Persisten enlaces de marca del upstream en funciones visuales y algunos mensajes heredados. Deben pasar a la configuración TitanesMC o eliminarse antes del lanzamiento.
5. La persistencia actual es un puente JSON local. Hay un esquema inicial en `database/schema.sql`, pero la migración final debe incluir repositorios MariaDB, migraciones, backups y comprobación de restauración.
6. Faltan pruebas con un bot real, permisos mínimos por comando, límites de rate y un despliegue reproducible en FeatherPanel/Pterodactyl.

## Criterio de salida

No se considera listo para producción hasta que `npm ci`, las pruebas, la auditoría de dependencias, la migración de base de datos y una prueba controlada en staging pasen sin secretos en el repositorio.
