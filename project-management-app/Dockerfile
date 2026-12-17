FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund

COPY . .
RUN npm run build

ENV PORT=5115
EXPOSE 5115

CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5115"]
