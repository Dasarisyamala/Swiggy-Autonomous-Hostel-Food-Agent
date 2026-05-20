import axios from 'axios';
import { logger } from '../utils/logger';

export class MCPClient {
  private foodEndpoint = process.env.SWIGGY_MCP_FOOD_ENDPOINT;
  private instamarfEndpoint = process.env.SWIGGY_MCP_INSTAMART_ENDPOINT;
  private dineoutEndpoint = process.env.SWIGGY_MCP_DINEOUT_ENDPOINT;
  private mcpKey = process.env.SWIGGY_MCP_KEY;

  // Food MCP Tools
  async searchRestaurants(params: any) {
    logger.debug('Calling searchRestaurants MCP tool');
    
    return await this.callMCP('swiggy-food', 'search_restaurants', params);
  }

  async getRestaurantMenu(restaurantId: string) {
    logger.debug(`Getting menu for restaurant ${restaurantId}`);
    
    return await this.callMCP('swiggy-food', 'get_restaurant_menu', {
      restaurant_id: restaurantId
    });
  }

  async updateFoodCart(cartParams: any) {
    logger.debug('Updating food cart');
    
    return await this.callMCP('swiggy-food', 'update_food_cart', cartParams);
  }

  async placeFoodOrder(orderParams: any) {
    logger.debug('Placing food order');
    
    return await this.callMCP('swiggy-food', 'place_food_order', orderParams);
  }

  // Instamart MCP Tools
  async searchProducts(query: string) {
    logger.debug(`Searching products: ${query}`);
    
    return await this.callMCP('swiggy-instamart', 'search_products', {
      query
    });
  }

  async updateInstamarfCart(cartParams: any) {
    logger.debug('Updating Instamart cart');
    
    return await this.callMCP('swiggy-instamart', 'update_cart', cartParams);
  }

  // Dineout MCP Tools
  async searchDineoutRestaurants(params: any) {
    logger.debug('Searching Dineout restaurants');
    
    return await this.callMCP('swiggy-dineout', 'search_restaurants_dineout', params);
  }

  async bookTable(bookingParams: any) {
    logger.debug('Booking table at restaurant');
    
    return await this.callMCP('swiggy-dineout', 'book_table', bookingParams);
  }

  // Generic MCP call
  private async callMCP(service: string, method: string, params: any) {
    try {
      const payload = {
        jsonrpc: '2.0',
        id: `req_${Date.now()}`,
        method,
        params
      };

      logger.info(`Calling MCP ${service}/${method}`);

      // In production, route to appropriate MCP endpoint
      const endpoint = this.getEndpoint(service);
      
      const response = await axios.post(endpoint, payload, {
        headers: {
          'Authorization': `Bearer ${this.mcpKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 15000
      });

      if (response.data.error) {
        logger.error(`MCP error: ${response.data.error.message}`);
        throw new Error(response.data.error.message);
      }

      return response.data.result;
    } catch (error) {
      logger.error(`Error calling MCP ${service}/${method}:`, error);
      throw error;
    }
  }

  private getEndpoint(service: string): string {
    switch (service) {
      case 'swiggy-food':
        return this.foodEndpoint || '';
      case 'swiggy-instamart':
        return this.instamarfEndpoint || '';
      case 'swiggy-dineout':
        return this.dineoutEndpoint || '';
      default:
        throw new Error(`Unknown service: ${service}`);
    }
  }
}
