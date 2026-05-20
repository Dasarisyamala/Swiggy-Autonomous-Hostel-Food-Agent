import { logger } from '../utils/logger';

export interface BudgetRequest {
  userId: string;
  dailyBudget?: number;
  weeklyBudget?: number;
}

export interface BudgetOptimizationParams {
  restaurants: any[];
  budget: number;
  items: any[];
}

export class BudgetAgent {
  async analyzeBudget(request: BudgetRequest) {
    logger.info(`Budget Agent: Analyzing budget for user ${request.userId}`);

    try {
      // Step 1: Fetch spending history
      const history = await this.fetchSpendingHistory(request.userId);
      
      // Step 2: Calculate trends
      const trends = this.calculateTrends(history);
      
      // Step 3: Generate recommendations
      const recommendations = this.generateRecommendations(trends, request);
      
      return {
        current_daily_budget: request.dailyBudget || 500,
        current_weekly_budget: request.weeklyBudget || 3500,
        trends,
        recommendations,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Error in budget agent:', error);
      throw error;
    }
  }

  async optimizeBudget(params: BudgetOptimizationParams) {
    logger.info(`Optimizing budget for ${params.restaurants.length} restaurants`);

    try {
      // Find best value options
      const optimized = this.findBestValue(params);
      
      return {
        optimized_selection: optimized,
        total_cost: this.calculateTotal(optimized),
        savings_possible: params.budget * 0.15
      };
    } catch (error) {
      logger.error('Error optimizing budget:', error);
      throw error;
    }
  }

  private async fetchSpendingHistory(userId: string) {
    logger.debug(`Fetching spending history for user ${userId}`);
    
    return [
      { date: '2024-05-19', amount: 350, category: 'Food' },
      { date: '2024-05-18', amount: 280, category: 'Food' },
      { date: '2024-05-17', amount: 420, category: 'Food' },
      { date: '2024-05-16', amount: 310, category: 'Food' }
    ];
  }

  private calculateTrends(history: any[]) {
    logger.debug('Calculating spending trends');
    
    const total = history.reduce((sum, entry) => sum + entry.amount, 0);
    const average = total / history.length;
    
    return {
      average_daily_spend: average,
      total_weekly_spend: total,
      trend: average > 350 ? 'increasing' : 'stable'
    };
  }

  private generateRecommendations(trends: any, request: BudgetRequest) {
    logger.debug('Generating budget recommendations');
    
    const recommendations = [];
    
    if (trends.average_daily_spend > 400) {
      recommendations.push({
        type: 'warning',
        message: 'Your daily spending is above average. Consider sharing meals with friends.'
      });
    }
    
    recommendations.push({
      type: 'tip',
      message: 'Early morning orders often have better discounts. Try ordering before 8 AM.'
    });
    
    return recommendations;
  }

  private findBestValue(params: BudgetOptimizationParams) {
    logger.debug('Finding best value options');
    
    return params.restaurants.map(r => ({
      ...r,
      value_score: this.calculateValueScore(r, params.budget)
    })).sort((a, b) => b.value_score - a.value_score);
  }

  private calculateValueScore(restaurant: any, budget: number): number {
    // Simple value calculation: rating / cost * delivery_time_inverse
    const ratingscore = restaurant.rating || 4;
    const costFactor = budget / (restaurant.avg_cost || 300);
    const deliveryFactor = 60 / (restaurant.delivery_time || 30);
    
    return (ratingscore * costFactor * deliveryFactor) * 10;
  }

  private calculateTotal(items: any[]): number {
    return items.reduce((sum, item) => sum + (item.cost || 0), 0);
  }
}
