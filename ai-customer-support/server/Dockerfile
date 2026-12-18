FROM node:20-slim

# No build toolchain needed: every dependency is a plain npm package and the
# database is a file, so the image stays boring on purpose.
WORKDIR /app

COPY package*.json ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund

COPY . .

# The Prisma client is generated, not committed, and the build is tsc.
RUN npx prisma generate
RUN npm run build

ENV NODE_ENV=production
ENV PORT=5101
EXPOSE 5101

# SQLite lives in a file. Mount a volume at /app/prisma to keep it.
VOLUME ["/app/prisma"]

CMD ["npm", "start"]
