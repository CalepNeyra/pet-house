FROM node:22.20.0-bookworm-slim
WORKDIR /app
ARG API_ORIGIN=http://api:4000
ENV API_ORIGIN=$API_ORIGIN NEXT_TELEMETRY_DISABLED=1
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
RUN chown -R node:node .next
USER node
EXPOSE 3000
CMD ["npm", "start"]
