FROM node:24-alpine
ENV NODE_ENV=production PORT=8080
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
WORKDIR /app
COPY app ./app
USER node
EXPOSE 8080
CMD ["node", "app/server.mjs"]
