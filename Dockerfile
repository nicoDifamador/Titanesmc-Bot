FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    npm_config_update_notifier=false \
    npm_config_fund=false

RUN apt-get update \
    && apt-get install --no-install-recommends -y \
      ffmpeg \
      g++ \
      libcairo2-dev \
      libgif-dev \
      libjpeg62-turbo-dev \
      libpango1.0-dev \
      librsvg2-dev \
      make \
      pkg-config \
      python3 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --legacy-peer-deps --no-audit --no-fund

COPY . .
RUN mkdir -p databases && chown -R node:node /app
USER node

CMD ["npm", "start"]
