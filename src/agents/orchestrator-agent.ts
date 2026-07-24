import axios from 'axios';
import { logger } from '../utils/logger';
import { RecommendationAgent } from './recommendation-agent';
import { BudgetAgent } from './budget-agent';
import { VoiceAgent } from './voice-agent';
import { AutomationAgent } from './automation-agent';

export interface IntentAtom {
  atom_id: string;
  vertical: 'food' | 'instamart' | 'dineout';
  action: string;
  entities: Record<string, any>;
  tool_chain: string[];
  priority: 'standard' | 'high' | 'urgent';
  depends_on: string | null;
}

export interface OrchestratorRequest {
  query: string;
  userId: string;
  context?: Record<string, any>;
}

// Shared singletons so state (e.g. workflows) persists across requests in this process
const recommendationAgent = new RecommendationAgent();
const budgetAgent = new BudgetAgent();
const voiceAgent = new VoiceAgent();
const automationAgent = new AutomationAgent();

export class OrchestratorAgent {
  private mcpKey = process.env.SWIGGY_MCP_KEY;
  private openaiKey = process.env.OPENAI_API_KEY;

  async processUserIntent(request: OrchestratorRequest) {
    logger.info(`Orchestrator processing intent for user: ${request.userId}`);

    try {
      const intents = await this.parseIntent(request.query);
      const atoms = this.splitIntoAtoms(intents);
      const results = await this.executeAtoms(atoms, request);
      const aggregated = this.aggregateResults(results);

      return {
        atoms,
        results: aggregated,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Error in orchestrator:', error);
      throw error;
    }
  }

  async processVoiceInput(request: any) {
    logger.info(`Orchestrator processing voice for user: ${request.userId}`);

    try {
      const voiceResult = await voiceAgent.processVoiceCommand({
        audio: request.audio,
        userId: request.userId,
        language: request.language || 'en'
      });

      const orderResult = await this.processUserIntent({
        query: voiceResult.transcript,
        userId: request.userId
      });

      return {
        ...voiceResult,
        order: orderResult
      };
    } catch (error) {
      logger.error('Error in voice processing:', error);
      throw error;
    }
  }

  async createWorkflow(request: any) {
    logger.info(`Creating workflow for user: ${request.userId}`);

    try {
      const validated = this.validateWorkflow(request.workflow);

      if (!validated) {
        throw new Error('Workflow must include a trigger and an action');
      }

      const created = await automationAgent.createWorkflow({
        ...request.workflow,
        userId: request.userId
      });

      return created;
    } catch (error) {
      logger.error('Error creating workflow:', error);
      throw error;
    }
  }

  async listWorkflows(userId: string) {
    return automationAgent.listWorkflows(userId);
  }

  private async parseIntent(query: string): Promise<any> {
    logger.debug(`Parsing intent: ${query}`);

    const lower = query.toLowerCase();

    const budgetMatch = query.match(/(?:under|below|less than)?\s*₹?\s*(\d{2,5})/i);
    const budget = budgetMatch ? parseInt(budgetMatch[1], 10) : 200;

    const cuisineKeywords: Record<string, string> = {
      biryani: 'Biryani',
      chinese: 'Chinese',
      italian: 'Italian',
      pizza: 'Italian',
      'north indian': 'North Indian',
      'south indian': 'South Indian',
      coffee: 'Beverages',
      snack: 'Snacks'
    };

    let cuisine = 'any';
    for (const [keyword, mapped] of Object.entries(cuisineKeywords)) {
      if (lower.includes(keyword)) {
        cuisine = mapped;
        break;
      }
    }

    return {
      primary_intent: 'order_food',
      budget,
      cuisine
    };
  }

  private splitIntoAtoms(intents: any): IntentAtom[] {
    const atoms: IntentAtom[] = [];

    atoms.push({
      atom_id: `atom_${Date.now()}`,
      vertical: 'food',
      action: 'search_and_filter',
      entities: intents,
      tool_chain: ['search_restaurants', 'filter_by_budget'],
      priority: 'standard',
      depends_on: null
    });

    return atoms;
  }

  private async executeAtoms(atoms: IntentAtom[], request: OrchestratorRequest): Promise<any[]> {
    logger.debug(`Executing ${atoms.length} atoms`);

    const results = await Promise.all(
      atoms.map(atom => this.executeAtom(atom, request))
    );

    return results;
  }

  private async executeAtom(atom: IntentAtom, request: OrchestratorRequest): Promise<any> {
    logger.debug(`Executing atom: ${atom.atom_id}`);

    try {
      const budget = atom.entities.budget ?? 200;
      const cuisine = atom.entities.cuisine !== 'any' ? atom.entities.cuisine : undefined;

      const recommendation = await recommendationAgent.generateRecommendations({
        budget,
        cuisine,
        userId: request.userId,
        location: request.context?.location
      });

      const budgetAnalysis = await budgetAgent.optimizeBudget({
        restaurants: recommendation.recommendations,
        budget,
        items: []
      });

      return {
        atom_id: atom.atom_id,
        status: 'success',
        data: {
          restaurants: budgetAnalysis.optimized_selection,
          budget_used: budget,
          savings_possible: budgetAnalysis.savings_possible
        }
      };
    } catch (error) {
      logger.error(`Error executing atom ${atom.atom_id}:`, error);
      return {
        atom_id: atom.atom_id,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private aggregateResults(results: any[]): any {
    logger.debug('Aggregating results');

    const allRestaurants = results
      .filter(r => r.status === 'success')
      .flatMap(r => r.data.restaurants);

    return {
      recommendations: allRestaurants,
      budget_optimized: true,
      total_results: results.length
    };
  }

  private validateWorkflow(workflow: any): boolean {
    return workflow && workflow.trigger && workflow.action;
  }
}