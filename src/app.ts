import express, { Express, Request, Response } from 'express';
import http from 'http';
import dotenv from 'dotenv';
import { OrchestratorAgent } from './agents/orchestrator-agent';
import { initializeSocket } from './services/socket-service';
import { logger } from './utils/logger';

dotenv.config();

const app: Express = express();
const port = process.env.PORT || 3000;
const serverPort = process.env.SERVER_PORT || 5000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'swiggy-autonomous-hostel-food-agent'
  });
});

// Orchestrator endpoint
app.post('/api/order', async (req: Request, res: Response) => {
  try {
    const { userQuery, userId, context } = req.body;

    logger.info(`Processing user query from ${userId}: ${userQuery}`);

    const orchestrator = new OrchestratorAgent();
    const result = await orchestrator.processUserIntent({
      query: userQuery,
      userId,
      context
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Error processing order:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Voice endpoint
app.post('/api/voice', async (req: Request, res: Response) => {
  try {
    const { audioData, userId, language } = req.body;

    logger.info(`Processing voice input from ${userId} in ${language}`);

    const orchestrator = new OrchestratorAgent();
    const result = await orchestrator.processVoiceInput({
      audio: audioData,
      userId,
      language: language || 'te'
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Error processing voice:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Workflow endpoint
app.post('/api/workflows', async (req: Request, res: Response) => {
  try {
    const { workflow, userId } = req.body;

    logger.info(`Creating workflow for ${userId}`);

    const orchestrator = new OrchestratorAgent();
    const result = await orchestrator.createWorkflow({
      workflow,
      userId
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Error creating workflow:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// List workflows for a user
app.get('/api/workflows', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;

    if (!userId) {
      return res.status(400).json({ success: false, error: 'userId query param is required' });
    }

    const orchestrator = new OrchestratorAgent();
    const workflows = await orchestrator.listWorkflows(userId);

    res.json({ success: true, data: workflows });
  } catch (error) {
    logger.error('Error listing workflows:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create HTTP server and attach Socket.io for realtime order/voice updates
const httpServer = http.createServer(app);
initializeSocket(httpServer);

// Start server
httpServer.listen(serverPort, () => {
  logger.info(`🚀 Server running on port ${serverPort}`);
  logger.info(`🔌 Socket.io realtime layer active`);
});

// Export for testing
export { app };