FROM node:18-alpine

WORKDIR /app

# Copy backend package files
COPY backend/package*.json ./backend/
WORKDIR /app/backend
RUN npm install --only=production

WORKDIR /app

# Copy backend code
COPY backend ./backend

# Copy frontend
COPY frontend ./frontend

EXPOSE 3000

CMD ["node", "backend/server.js"]
