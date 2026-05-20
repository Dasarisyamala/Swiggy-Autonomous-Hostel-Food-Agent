FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY src/ ./src/

# Expose ports
EXPOSE 3000 5000 5001

# Build and start
CMD npm run build && npm start
