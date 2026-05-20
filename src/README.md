# Swiggy Autonomous Hostel Food Agent - Source Code

This directory contains the core implementation of the Swiggy Autonomous Hostel Food Agent system.

## Directory Structure

```
src/
├── agents/                 # Multi-agent orchestration system
│   ├── orchestrator-agent.ts      # Main orchestrator coordinating all agents
│   ├── recommendation-agent.ts    # Restaurant & food recommendations
│   ├── budget-agent.ts            # Budget optimization & analytics
│   ├── voice-agent.ts             # Telugu & multilingual voice processing
│   ├── automation-agent.ts        # Autonomous workflow execution
│   └── memory-agent.ts            # User preference learning (future)
│
├── mcp/                    # Swiggy MCP integrations
│   └── client.ts           # MCP JSON-RPC client
│
├── services/               # Core services
│   ├── socket-service.ts   # Real-time WebSocket communication
│   └── database-service.ts # Database operations (future)
│
├── api/                    # API route handlers (future)
│   ├── orders.ts
│   ├── workflows.ts
│   └── voice.ts
│
├── types/                  # TypeScript type definitions
│   └── index.ts
│
├── utils/                  # Utility functions
│   └── logger.ts           # Structured logging
│
└── app.ts                  # Main Express application entry point
```

## Key Components

### Orchestrator Agent
Coordinates all system agents, processes user intents, and manages multi-stream execution.

**Key Functions:**
- `processUserIntent()` - Parse and execute user text queries
- `processVoiceInput()` - Handle voice-based interactions
- `createWorkflow()` - Define autonomous workflows

### Recommendation Agent
Provides personalized restaurant and food recommendations based on budget, preferences, and history.

**Key Functions:**
- `generateRecommendations()` - Get curated recommendations
- Integration with budget constraints
- User preference learning

### Budget Agent
Analyzes spending habits and optimizes meal selections for value.

**Key Functions:**
- `analyzeBudget()` - Review spending trends
- `optimizeBudget()` - Find best-value options
- Budget recommendations and alerts

### Voice Agent
Processes Telugu and other regional language voice commands.

**Key Functions:**
- `processVoiceCommand()` - Handle voice input
- `transcribeAudio()` - Convert audio to text
- `generateSpeech()` - Text-to-speech output
- Language detection and support for Telugu, Hindi, Tamil, Kannada

### Automation Agent
Manages autonomous workflows and scheduled tasks.

**Key Functions:**
- `createWorkflow()` - Define automation rules
- `executeWorkflow()` - Trigger scheduled actions
- `listWorkflows()` - Retrieve user workflows

## Running the Application

### Development Mode
```bash
npm install
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

### Docker
```bash
docker-compose up
```

## API Endpoints

### Text-Based Ordering
```
POST /api/order
{
  "userQuery": "Find dinner under ₹100",
  "userId": "user_123",
  "context": {}
}
```

### Voice-Based Ordering
```
POST /api/voice
{
  "audioData": "<base64_encoded_audio>",
  "userId": "user_123",
  "language": "te"
}
```

### Workflow Management
```
POST /api/workflows
{
  "workflow": {
    "name": "Daily Coffee",
    "trigger": "daily_at_9am",
    "action": "suggest_coffee"
  },
  "userId": "user_123"
}
```

## Integration with Swiggy MCP

The system communicates with Swiggy's MCP servers via JSON-RPC 2.0:

- **Food MCP** - Restaurant search, menu retrieval, order placement
- **Instamart MCP** - Product search, cart management
- **Dineout MCP** - Restaurant discovery, table booking

## Environment Variables

See `.env.example` for all required variables.

Key configurations:
- `OPENAI_API_KEY` - LLM for intent parsing
- `SWIGGY_MCP_KEY` - Authentication for MCP servers
- `REDIS_URL` - Session management
- `WHISPER_API_KEY` - Voice transcription

## Future Enhancements

- Multi-language support expansion
- Advanced memory agent for personalization
- WhatsApp integration
- Smartwatch triggers
- Emotion-aware recommendations
- Collaborative group ordering

---

Built with precision for the Swiggy MCP Ecosystem
