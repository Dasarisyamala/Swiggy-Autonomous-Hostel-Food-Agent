# Quick Start Guide

Get the Swiggy Autonomous Hostel Food Agent up and running in 5 minutes!

## Prerequisites

- Node.js 18+
- Docker & Docker Compose (optional)
- Git

## Installation Steps

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/swiggy-autonomous-hostel-food-agent.git
cd swiggy-autonomous-hostel-food-agent
```

### 2. Setup Environment Variables

```bash
cp .env.example .env
```

Edit `.env` and add your API keys:
```env
OPENAI_API_KEY=your_key_here
SWIGGY_MCP_KEY=your_key_here
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start Services

**Option A: Using Docker (Recommended)**
```bash
docker-compose up
```

**Option B: Manual Setup**
```bash
# Terminal 1: Start Redis
redis-server

# Terminal 2: Start PostgreSQL (or use a managed DB)
# Configure POSTGRES_URL in .env

# Terminal 3: Start the application
npm run dev
```

### 5. Test the Application

```bash
# In a new terminal
curl -X POST http://localhost:5000/api/order \
  -H "Content-Type: application/json" \
  -d '{
    "userQuery": "Find dinner under 100 rupees",
    "userId": "user_123",
    "context": {}
  }'
```

## API Examples

### 1. Text-Based Food Ordering

```bash
curl -X POST http://localhost:5000/api/order \
  -H "Content-Type: application/json" \
  -d '{
    "userQuery": "Find biryani restaurants with budget under ₹200",
    "userId": "user_123",
    "context": {
      "location": { "latitude": 13.0,  "longitude": 80.0 }
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "atoms": [...],
    "results": {
      "recommendations": [
        {
          "id": "rst_001",
          "name": "Behrouz Biryani",
          "rating": 4.3,
          "budget_friendly": true
        }
      ]
    }
  }
}
```

### 2. Voice-Based Ordering

```bash
curl -X POST http://localhost:5000/api/voice \
  -H "Content-Type: application/json" \
  -d '{
    "audioData": "<base64_encoded_audio>",
    "userId": "user_123",
    "language": "te"
  }'
```

### 3. Create Autonomous Workflow

```bash
curl -X POST http://localhost:5000/api/workflows \
  -H "Content-Type: application/json" \
  -d '{
    "workflow": {
      "name": "Morning Coffee Alert",
      "trigger": "daily_at_9am",
      "action": "suggest_coffee",
      "enabled": true
    },
    "userId": "user_123"
  }'
```

## Key Features to Try

### 1. Budget Optimization
Automatically find the best value meals within your budget.

```bash
curl -X POST http://localhost:5000/api/order \
  -d '{"userQuery": "cheap food under 50 rupees", "userId": "u1"}'
```

### 2. Voice Commands (Telugu)
Order using Telugu voice commands.

Supported queries:
- నాకు బిర్యాని కావాలి (I want biryani)
- 100 రూపాయల లోపు ఫుడ్ చూపించు (Show food under ₹100)

### 3. Autonomous Workflows
Create schedules for automatic order suggestions.

### 4. Multi-Agent Orchestration
The system automatically:
- Parses your intent
- Searches restaurants
- Analyzes budget
- Generates recommendations
- Optimizes delivery

## Docker Compose Services

The `docker-compose.yml` includes:

- **app**: Main Express application
- **redis**: Session caching and state management
- **postgres**: User data and order history
- **pgadmin**: Database management UI (http://localhost:5050)

## Logging

Logs are written to:
- Console (real-time)
- `combined.log` (all logs)
- `error.log` (errors only)

View in real-time:
```bash
tail -f combined.log
```

## Development Commands

```bash
# Development mode with hot-reload
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run tests
npm test

# Lint code
npm run lint

# Format code
npm run format
```

## Connecting to Swiggy MCP

Update environment variables to enable MCP:

```env
SWIGGY_MCP_FOOD_ENDPOINT=https://mcp.swiggy.com/food
SWIGGY_MCP_INSTAMART_ENDPOINT=https://mcp.swiggy.com/instamart
SWIGGY_MCP_DINEOUT_ENDPOINT=https://mcp.swiggy.com/dineout
```

## Troubleshooting

### Port Already in Use
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Or use a different port
PORT=3001 npm run dev
```

### Redis Connection Error
```bash
# Make sure Redis is running
redis-cli ping
# Should return: PONG
```

### Environment Variables Not Loading
```bash
# Make sure .env file exists
ls -la .env

# Reload environment
npm run dev
```

## Next Steps

1. ✅ Set up environment variables
2. ✅ Start the development server
3. ✅ Test API endpoints
4. ✅ Create your first workflow
5. ✅ Explore the codebase in `src/`
6. ✅ Read [CONTRIBUTING.md](CONTRIBUTING.md) for development

## Support

- 📖 [Full README](./README.md)
- 💻 [Source Code Documentation](./src/README.md)
- 🤝 [Contributing Guide](./CONTRIBUTING.md)
- 📝 [License](./LICENSE)

---

Ready to transform food ordering? Let's go! 🚀
