# Auditoría de seguridad y producción

## Estado actual

- El token, claves de APIs, propietario, URLs públicas y canales de radio se leen desde `.env`; no se necesitan credenciales en el repositorio.
- `npm test` ejecuta `audit:secrets`, que inspecciona los archivos versionados en busca de tokens Discord, claves privadas y claves AWS.
- El enlace de invitación generado usa `permissions=0` y no concede privilegios administrativos por defecto.
- Los comandos de publicación de embeds requieren `MANAGE_MESSAGES`; la auditoría evita que vuelvan a usar `VIEW_AUDIT_LOG` como permiso excesivo.
- El bloque de evaluación arbitraria (`eval`) del upstream fue retirado.
- La categoría `🔞 NSFW Commands` se conserva como referencia histórica, pero no se carga en el runtime de TitanesMC.
- El arranque sin `DISCORD_TOKEN` falla de forma explícita y no intenta autenticarse.
- `npm test` cubre imports, sintaxis, carga completa de comandos y módulos activos sin autenticación, operaciones del store JSON, operaciones del store MariaDB con pool simulado y normalización del adaptador musical.
- El runtime registra rechazos/promesas no controladas, excepciones y apagado ordenado; los comandos asíncronos propagan sus errores al handler central. El gate de autenticación también cierra el pool MariaDB cuando el arranque es inválido.
- `calc` limita longitud y caracteres antes de pasarlos al parser matemático; no evalúa JavaScript ni acepta funciones dinámicas.

## Riesgos pendientes antes de producción

1. `npm audit --omit=dev` queda en 0 vulnerabilidades después de retirar `jimp`, `translatte` y `urban.js`, y fijar las dependencias transitivas del gestor de sorteos. `npm ci --omit=dev` fue validado después del cambio.
2. `discord-giveaways@6` se mantiene porque la rama recomendada por npm (`5.1.1`) falla al cargar con Discord.js 14 (`Discord.Intents is not a constructor`). Sus dependencias transitivas `deepmerge-ts` y `serialize-javascript` están fijadas mediante `overrides`; queda pendiente migrar el sistema de sorteos a un manager propio o una alternativa compatible.
3. La compatibilidad Discord.js 12 → 14 todavía usa un puente temporal (`src/discord-compat.js`). Los comandos de música, radio y eventos deben migrarse a APIs nativas modernas y probarse con un servidor de staging.
4. Los enlaces de marca del upstream fueron retirados de los comandos y mensajes activos; la referencia histórica queda únicamente en `docs/UPSTREAM.md` y avisos de procedencia.
5. La persistencia actual conserva un puente JSON local para migración. Economía, configuración y sistemas heredados ya comparten el backend seleccionado; hay esquema inicial, migración transaccional, backup/restauración documentados y espera de escrituras pendientes en `database/schema.sql` y `scripts/`. La ruta MariaDB fue validada localmente con una instancia efímera (incluyendo los nueve stores del runtime, migración JSON y dump/restore); falta repetir la validación completa en staging.
6. Faltan pruebas con un bot real, revisión final de permisos por comando y validación del Dockerfile en el entorno FeatherPanel/Pterodactyl.

La instalación todavía muestra avisos de mantenimiento de dependencias transitivas de `@distube/spotify` y `canvas` (`superagent`, `prebuild-install`, entre otras). Las transcripciones ya usan `docx` en lugar de `officegen`. Estos avisos no tienen vulnerabilidades reportadas por `npm audit`, pero quedan registrados como deuda técnica para revisar el adaptador de Spotify y evaluar el stack nativo de imágenes.

La versión compatible de `canvacord` se fijó en `5.4.10`; `6.x` fue probada y descartada porque elimina las APIs `Canvas`, `Rank`, `Welcomer` y `Leaver` utilizadas por los comandos visuales. Su migración requiere adaptar esos comandos individualmente.

## Criterio de salida

No se considera listo para producción hasta que `npm ci`, las pruebas, la auditoría de dependencias, la migración de base de datos y una prueba controlada en staging pasen sin secretos en el repositorio.
