import express, {
  Express,
  Request,
  Response
} from 'express';

import http from 'http';
import path from 'path';
import dotenv from 'dotenv';

import {
  OrchestratorAgent
} from './agents/orchestrator-agent';

import {
  HostelMealService
} from './services/hostel-meal-service';

import {
  initializeSocket
} from './services/socket-service';

import {
  logger
} from './utils/logger';

dotenv.config();

const app: Express = express();

const serverPort = Number(
  process.env.SERVER_PORT || 5000
);

const orchestrator =
  new OrchestratorAgent();

const hostelMealService =
  new HostelMealService();

/*
 * Public folder location.
 *
 * This works when running through ts-node
 * and when the project is compiled.
 */
const publicDirectory =
  path.join(
    __dirname,
    '..',
    'public'
  );

// Middleware
app.use(
  express.json()
);

app.use(
  express.urlencoded({
    extended: true
  })
);

/*
 * Serve index.html, images, CSS and
 * frontend JavaScript from public.
 */
app.use(
  express.static(
    publicDirectory
  )
);

/*
 * Explicit homepage route.
 */
app.get(
  '/',
  (
    _req: Request,
    res: Response
  ) => {
    return res.sendFile(
      path.join(
        publicDirectory,
        'index.html'
      )
    );
  }
);

// Health check
app.get(
  '/health',
  (
    _req: Request,
    res: Response
  ) => {
    return res.json({
      status: 'healthy',

      timestamp:
        new Date().toISOString(),

      service:
        'swiggy-autonomous-hostel-food-agent'
    });
  }
);

import {
  SwiggyMealService
} from './services/swiggy-meal-service';

const swiggyMealService =
  new SwiggyMealService();

/*
 * Student-group and college-event
 * meal planning endpoint.
 */
app.post(
  '/api/hostel-meal',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const query =
        typeof req.body?.query ===
          'string'
          ? req.body.query.trim()
          : '';

      if (!query) {
        return res.status(400).json({
          success: false,

          error:
            'Please enter a food or event meal request.'
        });
      }

      logger.info(
        `Processing meal request: ${query}`
      );

      const result =
        await hostelMealService.processRequest(
          query
        );

      logger.info(
        `Detected order mode: ${result.orderMode}`
      );

      logger.info(
        `Generated ${result.plans.length} meal plan(s)`
      );

      return res.status(200).json({
        success:
          result.success,

        orderMode:
          result.orderMode,

        source:
          result.source || 'local',

        requestedRestaurant:
          result.requestedRestaurant || null,

        restaurant:
          result.restaurant || null,

        items:
          result.items || [],

        quotationRequired:
          result.quotationRequired,

        approvalRequired:
          result.approvalRequired,

        missingInformation:
          result.missingInformation,

        intent:
          result.intent,

        recommendations:
          result.recommendations,

        plans:
          result.plans,

        bestPlan:
          result.bestPlan,

        message:
          result.message,

        error:
          result.error,

        fallbackNotice:
          result.fallbackNotice
      });
    } catch (error) {
      logger.error(
        'Meal request failed:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unable to process the meal request.'
      });
    }
  }
);

/*
 * Direct Swiggy MCP meal search endpoint.
 */
app.post(
  '/api/swiggy/meal-search',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const restaurant =
        typeof req.body?.restaurant ===
          'string'
          ? req.body.restaurant.trim()
          : '';

      const dish =
        typeof req.body?.dish ===
          'string'
          ? req.body.dish.trim()
          : 'biryani';

      const addressTag =
        typeof req.body?.addressTag ===
          'string'
          ? req.body.addressTag.trim()
          : 'Home';

      const vegFilter =
        req.body?.vegFilter === 1
          ? 1
          : 0;

      if (!restaurant) {
        return res.status(400).json({
          success: false,

          error:
            'restaurant parameter is required.'
        });
      }

      const result =
        await swiggyMealService.searchMeal(
          restaurant,
          dish,
          addressTag,
          vegFilter
        );

      return res.status(200).json({
        source: 'swiggy',

        requestedRestaurant:
          restaurant,

        restaurant:
          result.restaurant || null,

        items:
          result.items || [],

        error:
          result.error
      });
    } catch (error) {
      logger.error(
        'Swiggy meal search endpoint error:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unable to complete Swiggy meal search.'
      });
    }
  }
);

// Existing orchestrator endpoint
app.post(
  '/api/order',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const {
        userQuery,
        userId = 'demo_user',
        context
      } = req.body;

      if (
        typeof userQuery !==
          'string' ||
        userQuery.trim().length === 0
      ) {
        return res.status(400).json({
          success: false,

          error:
            'userQuery is required.'
        });
      }

      logger.info(
        `Processing user query from ${userId}: ${userQuery}`
      );

      const result =
        await orchestrator
          .processUserIntent({
            query:
              userQuery.trim(),

            userId,

            context
          });

      return res.json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error(
        'Error processing order:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

// Voice endpoint
app.post(
  '/api/voice',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const {
        audioData,
        userId = 'demo_user',
        language
      } = req.body;

      if (!audioData) {
        return res.status(400).json({
          success: false,

          error:
            'audioData is required.'
        });
      }

      logger.info(
        `Processing voice input from ${userId}`
      );

      const result =
        await orchestrator
          .processVoiceInput({
            audio:
              audioData,

            userId,

            language:
              language || 'en'
          });

      return res.json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error(
        'Error processing voice:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

// Create workflow
app.post(
  '/api/workflows',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const {
        workflow,
        userId = 'demo_user'
      } = req.body;

      if (!workflow) {
        return res.status(400).json({
          success: false,

          error:
            'workflow is required.'
        });
      }

      const result =
        await orchestrator
          .createWorkflow({
            workflow,
            userId
          });

      return res.json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error(
        'Error creating workflow:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

// List workflows
app.get(
  '/api/workflows',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const userId =
        req.query.userId as string;

      if (!userId) {
        return res.status(400).json({
          success: false,

          error:
            'userId query parameter is required.'
        });
      }

      const workflows =
        await orchestrator
          .listWorkflows(
            userId
          );

      return res.json({
        success: true,
        data: workflows
      });
    } catch (error) {
      logger.error(
        'Error listing workflows:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

// Get user memory
app.get(
  '/api/memory',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const userId =
        req.query.userId as string;

      if (!userId) {
        return res.status(400).json({
          success: false,

          error:
            'userId query parameter is required.'
        });
      }

      const memory =
        await orchestrator
          .getMemory(
            userId
          );

      return res.json({
        success: true,
        data: memory
      });
    } catch (error) {
      logger.error(
        'Error fetching memory:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

// Place order
app.post(
  '/api/order/place',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const {
        userId = 'demo_user',
        restaurantName,
        items,
        amount
      } = req.body;

      if (
        !restaurantName ||
        typeof amount !==
          'number'
      ) {
        return res.status(400).json({
          success: false,

          error:
            'restaurantName and amount are required.'
        });
      }

      logger.info(
        `Placing order for ${userId} at ${restaurantName}`
      );

      const order =
        await orchestrator
          .placeOrder({
            userId,

            restaurantName,

            items:
              Array.isArray(items)
                ? items
                : [],

            amount
          });

      return res.json({
        success: true,
        data: order
      });
    } catch (error) {
      logger.error(
        'Error placing order:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

// List orders
app.get(
  '/api/orders',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const userId =
        req.query.userId as string;

      if (!userId) {
        return res.status(400).json({
          success: false,

          error:
            'userId query parameter is required.'
        });
      }

      const orders =
        await orchestrator
          .listOrders(
            userId
          );

      return res.json({
        success: true,
        data: orders
      });
    } catch (error) {
      logger.error(
        'Error listing orders:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

// Update current location
app.post(
  '/api/location/update',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const {
        userId = 'demo_user',
        latitude,
        longitude,
        address
      } = req.body;

      if (
        typeof latitude !==
          'number' ||
        typeof longitude !==
          'number'
      ) {
        return res.status(400).json({
          success: false,

          error:
            'latitude and longitude are required.'
        });
      }

      const result =
        await orchestrator
          .updateCurrentLocation(
            userId,
            {
              latitude,
              longitude
            },
            address
          );

      return res.json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error(
        'Error updating location:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

// Save hostel location
app.post(
  '/api/location/hostel',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const {
        userId = 'demo_user',
        latitude,
        longitude,
        address
      } = req.body;

      if (
        typeof latitude !==
          'number' ||
        typeof longitude !==
          'number'
      ) {
        return res.status(400).json({
          success: false,

          error:
            'latitude and longitude are required.'
        });
      }

      const result =
        await orchestrator
          .setHostelLocation(
            userId,
            {
              latitude,
              longitude
            },
            address
          );

      return res.json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error(
        'Error setting hostel location:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

// Get stored locations
app.get(
  '/api/location',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const userId =
        req.query.userId as string;

      if (!userId) {
        return res.status(400).json({
          success: false,

          error:
            'userId query parameter is required.'
        });
      }

      const result =
        await orchestrator
          .getLocations(
            userId
          );

      return res.json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error(
        'Error fetching location:',
        error
      );

      return res.status(500).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

// Nearby restaurants
app.get(
  '/api/restaurants/nearby',
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const userId =
        req.query.userId as string;

      const radiusKm =
        Number.parseFloat(
          (
            req.query.radius as string
          ) || '5'
        );

      if (!userId) {
        return res.status(400).json({
          success: false,

          error:
            'userId query parameter is required.'
        });
      }

      const nearby =
        await orchestrator
          .getNearbyRestaurants(
            userId,
            radiusKm
          );

      return res.json({
        success: true,
        data: nearby
      });
    } catch (error) {
      logger.error(
        'Error fetching nearby restaurants:',
        error
      );

      return res.status(400).json({
        success: false,

        error:
          error instanceof Error
            ? error.message
            : 'Unknown error'
      });
    }
  }
);

/// Start HTTP server and Socket.IO only on the local computer
if (process.env.VERCEL !== '1') {
  const httpServer = http.createServer(app);

  initializeSocket(httpServer);

  httpServer.listen(
    serverPort,
    () => {
      logger.info(
        `🚀 Server running on port ${serverPort}`
      );

      logger.info(
        '🔌 Socket.io realtime layer active'
      );

      logger.info(
        `🌐 Open http://localhost:${serverPort}`
      );
    }
  );
}

// Required by Vercel
export default app;