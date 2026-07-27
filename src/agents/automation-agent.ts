import { logger } from '../utils/logger';
import { broadcast } from '../services/socket-service';
import { Coordinates, estimateDeliveryMinutes, haversineDistanceKm } from '../utils/geo';
import { DeliveryAgent } from './delivery-agent';

export interface Workflow {
  id?: string;
  name: string;
  trigger: string;
  action: string;
  frequency?: 'once' | 'daily' | 'weekly';
  userId: string;
  enabled: boolean;
}

export type OrderStage = 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered';

export interface OrderRecord {
  orderId: string;
  userId: string;
  restaurantName: string;
  items: string[];
  amount: number;
  stage: OrderStage;
  createdAt: string;
  etaMinutes: number;
  restaurantLocation?: Coordinates;
  userLocation?: Coordinates;
}

const STAGE_SEQUENCE: OrderStage[] = ['confirmed', 'preparing', 'out_for_delivery', 'delivered'];
const STAGE_LABELS: Record<OrderStage, string> = {
  confirmed: 'Order confirmed',
  preparing: 'Restaurant is preparing your food',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered — enjoy your meal!'
};
// Delay (ms) before moving to each stage — kept short so a demo doesn't need to wait long
const STAGE_DELAYS_MS = [0, 3000, 7000, 15000];

const deliveryAgent = new DeliveryAgent();

export class AutomationAgent {
  private workflows: Map<string, Workflow> = new Map();
  private orders: Map<string, OrderRecord> = new Map();

  async placeOrder(input: {
    userId: string;
    restaurantName: string;
    items: string[];
    amount: number;
    restaurantLocation?: Coordinates;
    userLocation?: Coordinates;
  }): Promise<OrderRecord> {
    const orderId = `ord_${Date.now()}`;

    const etaMinutes =
      input.restaurantLocation && input.userLocation
        ? estimateDeliveryMinutes(haversineDistanceKm(input.restaurantLocation, input.userLocation))
        : 25 + Math.round(Math.random() * 10);

    const order: OrderRecord = {
      orderId,
      userId: input.userId,
      restaurantName: input.restaurantName,
      items: input.items,
      amount: input.amount,
      stage: 'confirmed',
      createdAt: new Date().toISOString(),
      etaMinutes,
      restaurantLocation: input.restaurantLocation,
      userLocation: input.userLocation
    };

    this.orders.set(orderId, order);
    logger.info(`Automation Agent: Order ${orderId} placed for ${input.userId} at ${input.restaurantName}`);

    broadcast('order_status', {
      orderId,
      stage: 'confirmed',
      message: STAGE_LABELS.confirmed,
      etaMinutes,
      restaurantName: input.restaurantName
    });

    this.runTimeline(orderId);

    return order;
  }

  async getOrder(orderId: string): Promise<OrderRecord | null> {
    return this.orders.get(orderId) || null;
  }

  async listOrders(userId: string): Promise<OrderRecord[]> {
    return Array.from(this.orders.values())
      .filter(o => o.userId === userId)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  private runTimeline(orderId: string) {
    // Schedule each subsequent stage transition; this is a simulation
    // (no real delivery partner integration exists yet)
    STAGE_SEQUENCE.slice(1).forEach((stage, idx) => {
      setTimeout(() => {
        const order = this.orders.get(orderId);
        if (!order) return;

        order.stage = stage;
        this.orders.set(orderId, order);

        logger.info(`Automation Agent: Order ${orderId} → ${stage}`);
        broadcast('order_status', {
          orderId,
          stage,
          message: STAGE_LABELS[stage],
          etaMinutes: order.etaMinutes,
          restaurantName: order.restaurantName
        });

        // Kick off the simulated delivery movement once the order leaves the restaurant
        if (stage === 'out_for_delivery' && order.restaurantLocation && order.userLocation) {
          deliveryAgent.simulateDelivery({
            orderId,
            userId: order.userId,
            from: order.restaurantLocation,
            to: order.userLocation
          });
        }
      }, STAGE_DELAYS_MS[idx + 1]);
    });
  }

  async createWorkflow(workflow: Workflow): Promise<any> {
    logger.info(`Automation Agent: Creating workflow for user ${workflow.userId}`);

    try {
      const id = `wf_${Date.now()}`;
      const newWorkflow = { ...workflow, id };
      
      this.workflows.set(id, newWorkflow);
      
      logger.info(`Workflow created: ${id}`);
      
      return {
        success: true,
        workflow: newWorkflow
      };
    } catch (error) {
      logger.error('Error creating workflow:', error);
      throw error;
    }
  }

  async executeWorkflow(workflowId: string): Promise<any> {
    logger.info(`Executing workflow: ${workflowId}`);

    try {
      const workflow = this.workflows.get(workflowId);
      
      if (!workflow) {
        throw new Error(`Workflow not found: ${workflowId}`);
      }

      // Parse trigger
      const trigger = this.parseTrigger(workflow.trigger);
      
      // Check if triggered
      if (!this.shouldTrigger(trigger)) {
        logger.info(`Workflow ${workflowId} not triggered`);
        return { triggered: false };
      }

      // Execute action
      const result = await this.executeAction(workflow.action);
      
      return {
        triggered: true,
        workflow_id: workflowId,
        action_result: result
      };
    } catch (error) {
      logger.error(`Error executing workflow ${workflowId}:`, error);
      throw error;
    }
  }

  async listWorkflows(userId: string): Promise<Workflow[]> {
    logger.info(`Listing workflows for user ${userId}`);
    
    const userWorkflows = Array.from(this.workflows.values())
      .filter(w => w.userId === userId);
    
    return userWorkflows;
  }

  async updateWorkflow(workflowId: string, updates: Partial<Workflow>): Promise<Workflow> {
    logger.info(`Updating workflow: ${workflowId}`);

    const workflow = this.workflows.get(workflowId);
    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    const updated = { ...workflow, ...updates };
    this.workflows.set(workflowId, updated);
    
    return updated;
  }

  async deleteWorkflow(workflowId: string): Promise<boolean> {
    logger.info(`Deleting workflow: ${workflowId}`);
    return this.workflows.delete(workflowId);
  }

  private parseTrigger(trigger: string): any {
    logger.debug(`Parsing trigger: ${trigger}`);
    
    // Example: "daily_at_9pm" or "after_gym"
    const parts = trigger.split('_');
    
    return {
      type: parts[0],
      params: parts.slice(1).join('_')
    };
  }

  private shouldTrigger(trigger: any): boolean {
    const hour = new Date().getHours();
    
    switch (trigger.type) {
      case 'daily':
        return parseInt(trigger.params) === hour;
      case 'after':
        return this.checkContextualTrigger(trigger.params);
      default:
        return false;
    }
  }

  private checkContextualTrigger(context: string): boolean {
    // Placeholder for contextual checks
    logger.debug(`Checking contextual trigger: ${context}`);
    return false;
  }

  private async executeAction(action: string): Promise<any> {
    logger.debug(`Executing action: ${action}`);
    
    return {
      action,
      status: 'executed',
      timestamp: new Date().toISOString()
    };
  }
}