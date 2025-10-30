FROM node:18-alpine

RUN apk add --no-cache git curl build-base

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --production

COPY . ./

# RUN npm ci

ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001

CMD ["npm", "run", "start"]