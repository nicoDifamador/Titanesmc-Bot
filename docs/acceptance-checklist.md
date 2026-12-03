# Checklist de aceptación

Este documento distingue lo comprobado en el workspace de lo que requiere infraestructura externa. No se marca producción como lista mientras queden casillas externas pendientes.

| Criterio | Estado | Evidencia o bloqueo |
| --- | --- | --- |
| Instalación reproducible | ✅ | `npm ci --omit=dev --legacy-peer-deps` completado; `package-lock.json` v3. |
| Auditoría de dependencias | ✅ | `npm audit --omit=dev --audit-level=low`: 0 vulnerabilidades. |
| Ausencia de secretos expuestos | ✅ | `npm run audit:secrets` integrado en `npm test`. |
| Carga de comandos y módulos | ✅ | `npm test` carga 180 comandos y todos los módulos activos sin autenticación. |
| Gate de configuración | ✅ | `npm start` rechaza token/FFmpeg ausentes; el runtime cierra el pool MariaDB ante fallo. |
| Persistencia y reinicio | ✅ local / ☐ staging | MariaDB efímera validada con nueve stores, esquema, migración, dump/restore y lectura posterior; falta panel/Compose persistente. |
| Registro y ejecución contra Discord | ☐ | Requiere `DISCORD_TOKEN`, intents habilitados y un servidor de staging real. |
| Permisos por comando | ✅ estático / ☐ Discord | Auditoría de permisos mínimos y jerarquía en código; falta prueba con roles reales. |
| Música, filtros, radio y playlists | ✅ carga / ☐ funcional | DisTube 5 y plugins cargan; falta probar fuentes, FFmpeg, voz y estaciones en Discord. |
| Tickets, formularios y módulos comunitarios | ✅ carga / ☐ funcional | Módulos inicializan; falta probar concurrencia, permisos y eventos reales. |
| Estado Minecraft/Velocity | ✅ código / ☐ network | Java Server List Ping y API JSON validados unitariamente; falta conectar la network real. |
| Documentación e inventario | ✅ | `docs/functional-inventory.md`, `docs/security-audit.md`, `docs/deployment.md` y procedencia upstream actualizados. |
| Staging Docker/FeatherPanel | ☐ | Docker/FeatherPanel no están disponibles en el workspace; requiere entorno externo. |

## Condición de salida

La versión está preparada para staging, no declarada como producción. Para cerrar las casillas restantes se necesita un token de bot autorizado, un servidor Discord de prueba, FFmpeg y un entorno Docker/FeatherPanel con MariaDB persistente.
