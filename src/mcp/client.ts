import {
  Client
} from '@modelcontextprotocol/sdk/client/index.js';

import {
  StdioClientTransport
} from '@modelcontextprotocol/sdk/client/stdio.js';

import {
  logger
} from '../utils/logger';

type MCPArguments =
  Record<string, unknown>;

export class MCPClient {
  private readonly client =
    new Client({
      name:
        'swiggy-autonomous-hostel-food-agent',

      version:
        '1.0.0'
    });

  private transport:
    StdioClientTransport | null = null;

  private connected = false;

  private connecting:
    Promise<void> | null = null;

  /**
   * Connect to Swiggy Food MCP.
   *
   * mcp-remote handles:
   * - OAuth login
   * - Phone and OTP authentication
   * - Access-token storage
   * - MCP communication
   */
  async connect(): Promise<void> {
    if (this.connected) {
      return;
    }

    if (this.connecting) {
      return this.connecting;
    }

    this.connecting =
      this.openConnection();

    try {
      await this.connecting;
    } finally {
      this.connecting = null;
    }
  }

  private async openConnection():
    Promise<void> {
    const isWindows =
      process.platform === 'win32';

    this.transport =
      new StdioClientTransport({
        command:
          isWindows
            ? 'cmd.exe'
            : 'npx',

        args:
          isWindows
            ? [
                '/c',
                'npx',
                '-y',
                'mcp-remote',
                'https://mcp.swiggy.com/food'
              ]
            : [
                '-y',
                'mcp-remote',
                'https://mcp.swiggy.com/food'
              ],

        stderr:
          'inherit'
      });

    logger.info(
      'Connecting to Swiggy Food MCP...'
    );

    await this.client.connect(
      this.transport
    );

    this.connected = true;

    logger.info(
      'Connected to Swiggy Food MCP.'
    );
  }

  /**
   * Return all tools exposed by
   * Swiggy Food MCP.
   */
  async listTools() {
    await this.connect();

    return this.client.listTools();
  }

  /**
   * Generic MCP tool caller.
   */
  async callTool(
    toolName: string,
    argumentsValue:
      MCPArguments = {}
  ) {
    await this.connect();

    logger.info(
      `Calling Swiggy MCP tool: ${toolName}`
    );

    try {
      return await this.client.callTool({
        name:
          toolName,

        arguments:
          argumentsValue
      });
    } catch (error) {
      logger.error(
        `Swiggy MCP tool failed: ${toolName}`,
        error
      );

      throw error;
    }
  }

  /**
   * First test call.
   *
   * Returns the authenticated user's
   * saved Swiggy delivery addresses.
   */
  async getAddresses() {
    return this.callTool(
      'get_addresses'
    );
  }

  /**
   * Search restaurants using an address
   * returned by get_addresses.
   */
  async searchRestaurants(
    addressId: string,
    query: string
  ) {
    return this.callTool(
      'search_restaurants',
      {
        addressId,
        query
      }
    );
  }

  /**
   * Search menu items such as biryani,
   * pizza, meals, etc.
   */
  async searchMenu(
    addressId: string,
    query: string,
    vegFilter?: 0 | 1
  ) {
    const argumentsValue:
      MCPArguments = {
        addressId,
        query
      };

    if (
      vegFilter !== undefined
    ) {
      argumentsValue.vegFilter =
        vegFilter;
    }

    return this.callTool(
      'search_menu',
      argumentsValue
    );
  }

  /**
   * Get the full menu for one
   * restaurant.
   */
  async getRestaurantMenu(
    restaurantId: string
  ) {
    return this.callTool(
      'get_restaurant_menu',
      {
        restaurantId
      }
    );
  }

  /**
   * Add, remove or update food-cart
   * items.
   *
   * Use menu item IDs returned by
   * search_menu or get_restaurant_menu.
   */
  async updateFoodCart(
    cartArguments: MCPArguments
  ) {
    return this.callTool(
      'update_food_cart',
      cartArguments
    );
  }

  /**
   * Read the authenticated user's
   * current Swiggy food cart.
   */
  async getFoodCart() {
    return this.callTool(
      'get_food_cart'
    );
  }

  /**
   * Clear the current Swiggy food cart.
   */
  async flushFoodCart() {
    return this.callTool(
      'flush_food_cart'
    );
  }

  /**
   * Fetch available food coupons.
   */
  async fetchFoodCoupons() {
    return this.callTool(
      'fetch_food_coupons'
    );
  }

  /**
   * Apply a coupon to the current cart.
   */
  async applyFoodCoupon(
    code: string
  ) {
    return this.callTool(
      'apply_food_coupon',
      {
        code
      }
    );
  }

  /**
   * Place a real Swiggy order.
   *
   * This must only be called after the
   * user reviews and confirms the cart.
   */
  async placeFoodOrder(
    paymentMethod:
      'COD' = 'COD'
  ) {
    return this.callTool(
      'place_food_order',
      {
        paymentMethod
      }
    );
  }

  /**
   * Get active Swiggy food orders.
   */
  async getFoodOrders() {
    return this.callTool(
      'get_food_orders'
    );
  }

  /**
   * Get details of one food order.
   */
  async getFoodOrderDetails(
    orderId: string
  ) {
    return this.callTool(
      'get_food_order_details',
      {
        orderId
      }
    );
  }

  /**
   * Track one order or all active
   * orders.
   */
  async trackFoodOrder(
    orderId?: string
  ) {
    return this.callTool(
      'track_food_order',
      orderId
        ? {
            orderId
          }
        : {}
    );
  }

  /**
   * Close the MCP connection.
   */
  async close(): Promise<void> {
    if (!this.connected) {
      return;
    }

    await this.client.close();

    this.connected = false;
    this.transport = null;

    logger.info(
      'Swiggy Food MCP connection closed.'
    );
  }
}