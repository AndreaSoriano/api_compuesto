FROM node:18-alpine

RUN apk add --no-cache git curl build-base

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --production

COPY . ./

ENV NODE_ENV=production
ENV PORT=3002

EXPOSE 3002

CMD ["npm", "run", "start"]