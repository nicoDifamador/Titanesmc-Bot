# TitanesMC Bot

Bot multipropósito para la comunidad TitanesMC. Incluye moderación, utilidades, economía, ranking, tickets, configuración de servidores y música.

El proyecto parte del código upstream documentado en [UPSTREAM.md](docs/UPSTREAM.md). Se mantienen los avisos de licencia y procedencia; el runtime activo se está adaptando a la identidad, necesidades y políticas de TitanesMC.

## Requisitos

- Node.js 22.12 o superior.
- FFmpeg disponible en el sistema para reproducción y filtros de audio.
- Una librería Opus compatible; la instalación usa `opusscript` para evitar el binario nativo de `@discordjs/opus`.
- Un bot de Discord con `Message Content Intent`, `Guild Members` y `Presence Intent` habilitados cuando la instalación lo requiera.
- Para producción: almacenamiento persistente y, antes del lanzamiento final, MariaDB.

## Instalación local

```bash
git clone https://github.com/nicoDifamador/Titanesmc-Bot.git
cd Titanesmc-Bot
npm ci
cp .env.example .env
# editar .env y agregar DISCORD_TOKEN
npm test
npm start
```

Para un contenedor reproducible: `docker build -t titanesmc-bot .` y ejecutarlo pasando las variables de `.env.example`; la imagen ya incluye FFmpeg y corre sin privilegios root.

El bot se niega a iniciar si falta `DISCORD_TOKEN`. Las claves de integraciones son opcionales y deben permanecer fuera de Git.

## Configuración

Las variables están enumeradas en `.env.example`. Las más importantes son:

- `DISCORD_TOKEN`: token privado del bot.
- `BOT_PREFIX`: prefijo de comandos heredados.
- `BOT_INVITE_URL`, `BOT_SUPPORT_URL`, `BOT_WEBSITE_URL`: enlaces públicos de TitanesMC.
- `COMMAND_GUILD_ID`: ID del servidor de pruebas; registra los slash commands inmediatamente en ese servidor. Si se deja vacío, se registran globalmente y Discord puede tardar en propagarlos.
- `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SOUNDCLOUD_CLIENT_ID` y `SOUNDCLOUD_OAUTH_TOKEN`: fuentes musicales opcionales.
- `RADIO_GUILD_ID` y `RADIO_VOICE_CHANNEL_ID`: habilitan la radio fija solo si ambos están definidos.
- `MC_SERVER_HOST` y `MC_SERVER_PORT`: habilitan `mcstatus` mediante Java Server List Ping; `MC_STATUS_API_URL` es opcional para usar un endpoint JSON de la network/Velocity.

## Estado de producción

El arranque, la carga de módulos y la instalación reproducible están verificados localmente. La persistencia MariaDB ya tiene esquema, migrador y backup/restauración validados en una instancia efímera; falta repetir la validación completa en staging. El puente JSON no debe considerarse la solución final para varias réplicas. Antes de producción también faltan pruebas contra Discord, revisión completa de dependencias legacy, permisos mínimos por comando y validación del contenedor.

Consulta [security-audit.md](docs/security-audit.md) y [modernization-status.md](docs/modernization-status.md) para el estado detallado.
La evidencia requisito por requisito está en [acceptance-checklist.md](docs/acceptance-checklist.md).

## Créditos y licencia

La procedencia del código, el commit base, la licencia upstream y los créditos se registran en [UPSTREAM.md](docs/UPSTREAM.md). Las contribuciones específicas de TitanesMC se publican en este repositorio bajo los términos compatibles con esa licencia.
