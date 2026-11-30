FROM node:20-alpine

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

EXPOSE 5173

# Start Vite dev server with host flag so it's accessible from Docker host
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

