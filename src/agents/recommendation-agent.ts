import { logger } from '../utils/logger';

export interface RecommendationRequest {
  budget: number;
  cuisine?: string;
  userId: string;
  location?: { latitude: number; longitude: number };
  timeOfDay?: string;
}

export class RecommendationAgent {
  async generateRecommendations(request: RecommendationRequest) {
    logger.info(`Recommendation Agent: Generating recommendations for user ${request.userId}`);

    try {
      // Step 1: Fetch user preferences
      const userPreferences = await this.fetchUserPreferences(request.userId);
      
      // Step 2: Search restaurants using Swiggy MCP
      const restaurants = await this.searchRestaurants({
        budget: request.budget,
        cuisine: request.cuisine,
        location: request.location,
        preferences: userPreferences
      });
      
      // Step 3: Rank recommendations
      const ranked = this.rankRecommendations(restaurants, userPreferences);
      
      // Step 4: Add personalization
      const personalized = this.addPersonalization(ranked, userPreferences);
      
      return {
        recommendations: personalized,
        timestamp: new Date().toISOString(),
        optimized_budget: request.budget
      };
    } catch (error) {
      logger.error('Error in recommendation agent:', error);
      throw error;
    }
  }

  private async fetchUserPreferences(userId: string) {
    logger.debug(`Fetching preferences for user ${userId}`);
    
    return {
      favorite_cuisines: ['Biryani', 'Chinese', 'Italian'],
      dietary_restrictions: [],
      price_sensitivity: 'medium',
      order_frequency: 'high'
    };
  }

  private async searchRestaurants(params: any) {
    logger.debug('Searching restaurants with params:', params);
    
    return [
      {
        id: 'rst_001',
        name: 'Behrouz Biryani',
        rating: 4.3,
        delivery_time: 25,
        budget_friendly: true,
        cuisines: ['Mughlai', 'Biryani']
      },
      {
        id: 'rst_002',
        name: 'Foodie Junction',
        rating: 4.1,
        delivery_time: 20,
        budget_friendly: true,
        cuisines: ['North Indian', 'Chinese']
      }
    ];
  }

  private rankRecommendations(restaurants: any[], preferences: any) {
    logger.debug('Ranking recommendations');
    
    return restaurants.sort((a, b) => {
      const scoreA = this.calculateScore(a, preferences);
      const scoreB = this.calculateScore(b, preferences);
      return scoreB - scoreA;
    });
  }

  private calculateScore(restaurant: any, preferences: any): number {
    let score = restaurant.rating * 25;
    
    if (restaurant.budget_friendly) score += 15;
    if (restaurant.delivery_time <= 20) score += 10;
    
    return score;
  }

  private addPersonalization(restaurants: any[], preferences: any) {
    logger.debug('Adding personalization');
    
    return restaurants.map(restaurant => ({
      ...restaurant,
      personalization_score: Math.random() * 100,
      recommended_items: ['Biryani', 'Raita']
    }));
  }
}
