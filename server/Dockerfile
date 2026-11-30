FROM node:20-alpine

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

EXPOSE 5000

# Start server with nodemon for hot reload in development
CMD ["npm", "run", "dev"]

