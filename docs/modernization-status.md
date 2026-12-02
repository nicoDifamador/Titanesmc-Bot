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
- [x] Excluir la categoría NSFW del cargador de comandos TitanesMC.

## Fases pendientes

- [x] Reparar las dependencias bloqueantes y validar `npm ci`.
- [ ] Completar la eliminación de dependencias heredadas vulnerables.
- [ ] Elegir versión LTS y versión moderna de Discord.js.
- [ ] Migrar configuración a variables de entorno.
- [ ] Eliminar `eval`, secretos hardcodeados, IDs y publicidad heredada.
- [x] Excluir comandos NSFW.
- [ ] Migrar Enmap a MariaDB con migraciones y transacciones.
- [ ] Recuperar música y radio con una arquitectura mantenida.
- [ ] Adaptar identidad, idioma y permisos de TitanesMC.
- [ ] Añadir integraciones de Minecraft/Velocity.
- [ ] Preparar Docker/FeatherPanel/Pterodactyl.
- [ ] Añadir pruebas automatizadas e integración.
- [ ] Validar despliegue en un entorno de pruebas antes de producción.

No se autoriza el despliegue productivo hasta completar las validaciones funcionales y de seguridad.
