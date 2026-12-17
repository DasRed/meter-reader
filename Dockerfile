FROM node:26-alpine

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=40190
ENV METER_READER_CONFIG_PATH=/var/www/config

WORKDIR /var/www

# The web app is built in CI (npm run build, output: standalone). The standalone output contains the
# traced node_modules; the CI adds .next/static and public (standalone: true in ci.yml).
COPY ./.next/standalone /var/www
# package.json is copied last: Semantic Release bumps the version after the build.
COPY ./package.json /var/www/package.json

# settings, database, models and pictures, mount it as volume
RUN mkdir -p /var/www/config
VOLUME /var/www/config

EXPOSE 40190

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD wget --no-verbose --tries=1 --spider "http://127.0.0.1:${PORT}/api/health" || exit 1

CMD ["node", "server.js"]
