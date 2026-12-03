# TitanesMC Bot — inventario inicial

Inventario generado desde el baseline importado de Milrato (`d6f3b909cf3edb90c5cb29e7adfa4a400b87b800`).

## Alcance

- 215 comandos JavaScript.
- 12 módulos de sistema.
- 3 handlers principales.
- 9 directorios de persistencia heredada/compatibles.
- 13 categorías de comandos en el origen; la categoría NSFW se conserva como referencia, pero queda excluida del runtime TitanesMC.

## Matriz de recuperación

| Sistema | Ubicación heredada | Estado inicial | Acción TitanesMC |
| --- | --- | --- | --- |
| Núcleo y prefijos | `index.js`, `handlers/command.js` | No compatible con producción moderna | Migrar a intents y arquitectura actual |
| Moderación | `commands/⛔️ Moderation Commands/` | Recuperable, permisos demasiado amplios en algunos flujos | Conservar y aplicar permisos mínimos |
| Música | `commands/🎶 Music Commmands/`, `functions.js`, `index.js` | Bloqueado por dependencias y APIs antiguas | Recuperar con backend moderno, evaluar Lavalink |
| Filtros de audio | `commands/♨️ Music-Filter Commands/`, `config.json` | Depende del backend de audio | Mantener equivalencia funcional |
| Radio | `modules/radio.js`, `modules/radiomodule.js`, `radiostations.json` | Recuperable, URLs externas variables | Validar estaciones y disponibilidad |
| Playlists | `playlists.json`, `databases/playlist*` | Persistencia local | Migrar a MariaDB |
| Economía | `commands/💸 Economy Commands/`, `src/economy.js` | Store configurable JSON/MariaDB | Validar operaciones concurrentes y migración en staging |
| Ranking/XP | `modules/ranking.js`, `commands/📈 Ranking Commands/` | Persistencia Enmap | Migrar con compatibilidad de datos |
| Tickets | `modules/simpleticketmodule.js`, `commands/⛔️ Moderation Commands/close.js`, `src/transcript.js` | Transcripciones DOCX con temporales únicos y limpieza posterior | Validar cierre concurrente en staging y permisos del bot |
| Bienvenidas/despedidas | `modules/welcomeleavesytem.js` | Recuperable | Adaptar mensajes e identidad TitanesMC |
| Autoroles/reacciones | `modules/reactionrole.js` | Recuperable | Revisar eventos e intents |
| Aplicaciones | `modules/apply.js` | Recuperable | Adaptar formularios y persistencia |
| Logger | `modules/logger.js` | Recuperable | Revisar permisos, privacidad y auditoría |
| Chatbot externo | `modules/chatbot.js` | Clave hardcodeada y API antigua | Sustituir o parametrizar con proveedor aprobado |
| NSFW | `commands/🔞 NSFW Commands/` | No incluido en TitanesMC | Excluir y documentar |
| Fun/SFW/social | Categorías `👻`, `🕹`, `🤩` | Recuperable por partes | Traducir y adaptar a comunidad Minecraft |
| Estado Minecraft | `commands/🤖 Information Commands/mcstatus.js`, `src/minecraft-status.js` | Opt-in, Java Server List Ping o API JSON | Conectar la network/Velocity real y validar en staging |

## Estado de dependencias

Las dependencias importadas por el código están declaradas en el `package.json` raíz y `npm ci` genera un lockfile reproducible. La dependencia Git rota de `discord-giveaways` fue sustituida por una versión publicada.

Las dependencias directas legacy de imágenes y traducción fueron retiradas; `npm audit --omit=dev` queda limpio. Los créditos y la procedencia del upstream se conservan en `docs/UPSTREAM.md`, mientras que los enlaces operativos se configuran por entorno.
