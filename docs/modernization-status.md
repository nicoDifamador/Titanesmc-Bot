# Estado de modernización

## Fase 1 — importación e inventario

- [x] Importar el historial original.
- [x] Mantener `upstream` apuntando a Milrato.
- [x] Publicar el baseline en `origin/main`.
- [x] Registrar commit de procedencia.
- [x] Inventariar comandos, módulos, handlers y persistencia.
- [x] Identificar dependencias faltantes y bloqueadores de instalación.
- [x] Generar un `package-lock.json` reproducible con `npm ci`.
- [x] Eliminar los adaptadores nativos obsoletos de Enmap y `discord-economy`.
- [x] Añadir una capa de persistencia JSON compatible como puente de migración.
- [x] Migrar la configuración sensible a variables de entorno.
- [x] Eliminar el comando heredado de ejecución arbitraria (`eval`).
- [x] Adaptar el arranque base a intents y plugins de Discord.js 14/DisTube 5.
- [x] Añadir un adaptador transitorio para comandos heredados y eventos DisTube 5.
- [x] Añadir operaciones faltantes al puente de persistencia usadas por el código heredado.
- [x] Preparar un esquema MariaDB inicial para la migración escalonada.
- [x] Añadir backend MariaDB opcional con caché compatible y migrador JSON transaccional.
- [x] Conectar economía al backend de persistencia seleccionado y al migrador JSON/MariaDB.
- [x] Esperar escrituras pendientes al apagar y añadir scripts documentados de backup/restauración MariaDB.
- [x] Documentar instalación y parámetros de FeatherPanel/Pterodactyl sin desplegar.
- [x] Excluir la categoría NSFW del cargador de comandos TitanesMC.

## Fases pendientes

- [x] Reparar las dependencias bloqueantes y validar `npm ci`.
- [x] Actualizar Canvacord dentro de la API compatible y documentar la incompatibilidad de la rama 6.
- [x] Eliminar las dependencias directas vulnerables heredadas y validar `npm audit` limpio.
- [x] Elegir versión de Node y versión moderna de Discord.js.
- [x] Migrar secretos y configuración operativa a variables de entorno.
- [x] Eliminar IDs fijos y enlaces/publicidad heredada de comandos y configuración activa.
- [x] Excluir comandos NSFW.
- [ ] Activar MariaDB en staging y validar carga, escrituras, migración y restauración.
- [ ] Retirar el puente JSON después de validar MariaDB con repositorios, migraciones, transacciones y backups.
- [ ] Completar la recuperación de música y radio con una arquitectura mantenida.
- [ ] Completar la adaptación de identidad, idioma y permisos de TitanesMC.
- [ ] Añadir integraciones de Minecraft/Velocity.
- [x] Añadir comando opt-in con Java Server List Ping y fallback a estado JSON de Minecraft/Velocity sin datos simulados.
- [x] Documentar la preparación de FeatherPanel/Pterodactyl.
- [x] Añadir manejo de errores async, defaults seguros y apagado ordenado para paneles.
- [x] Añadir imagen Docker reproducible con Node 22, FFmpeg y dependencias nativas.
- [x] Añadir pruebas automatizadas de núcleo, imports, compatibilidad y validación de configuración.
- [ ] Validar despliegue en un entorno de pruebas antes de producción.

La persistencia MariaDB ya fue validada en una instancia efímera local con el esquema, escrituras, lectura después de recrear el store, migración JSON con fixture y dump/restore. Esta evidencia no sustituye la validación de staging con Docker/FeatherPanel y Discord real.

No se autoriza el despliegue productivo hasta completar las validaciones funcionales y de seguridad.
