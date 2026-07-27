import { logger } from '../utils/logger';

export interface OrderRecord {
  query: string;
  cuisine: string;
  budget: number;
  timestamp: string;
}

export interface UserMemory {
  userId: string;
  orderHistory: OrderRecord[];
  favoriteCuisine: string | null;
  averageBudget: number | null;
  totalOrders: number;
}

/**
 * Memory Agent
 *
 * Stores each user's recent order history and calculates:
 * - Favourite cuisine
 * - Average budget
 * - Total number of orders
 *
 * Note:
 * This implementation stores data in memory.
 * Data will be cleared whenever the server restarts.
 */
export class MemoryAgent {
  private readonly store: Map<string, OrderRecord[]> = new Map();

  private readonly maximumOrdersPerUser = 50;

  /**
   * Records a successfully completed order.
   */
  async recordOrder(
    userId: string,
    record: OrderRecord
  ): Promise<void> {
    if (!userId || !userId.trim()) {
      throw new Error('User ID is required to record an order.');
    }

    if (!record) {
      throw new Error('Order record is required.');
    }

    const normalisedUserId = userId.trim();

    const normalisedRecord: OrderRecord = {
      query: record.query?.trim() || '',
      cuisine: this.normaliseCuisine(record.cuisine),
      budget: this.normaliseBudget(record.budget),
      timestamp: record.timestamp || new Date().toISOString()
    };

    logger.debug(
      `Memory Agent recording order for ${normalisedUserId}: ` +
      `${normalisedRecord.cuisine} / ₹${normalisedRecord.budget}`
    );

    const existingHistory = this.store.get(normalisedUserId) || [];

    existingHistory.push(normalisedRecord);

    // Keep only the latest 50 orders.
    if (existingHistory.length > this.maximumOrdersPerUser) {
      existingHistory.splice(
        0,
        existingHistory.length - this.maximumOrdersPerUser
      );
    }

    this.store.set(normalisedUserId, existingHistory);
  }

  /**
   * Returns the complete memory summary for a user.
   */
  async getMemory(userId: string): Promise<UserMemory> {
    const normalisedUserId = userId?.trim();

    if (!normalisedUserId) {
      throw new Error('User ID is required to retrieve memory.');
    }

    const history = this.store.get(normalisedUserId) || [];

    if (history.length === 0) {
      return {
        userId: normalisedUserId,
        orderHistory: [],
        favoriteCuisine: null,
        averageBudget: null,
        totalOrders: 0
      };
    }

    const cuisineCounts: Record<string, number> = {};
    let totalBudget = 0;

    for (const order of history) {
      const cuisine = this.normaliseCuisine(order.cuisine);

      if (cuisine !== 'any') {
        cuisineCounts[cuisine] =
          (cuisineCounts[cuisine] || 0) + 1;
      }

      totalBudget += this.normaliseBudget(order.budget);
    }

    const favoriteCuisine = this.findFavoriteCuisine(cuisineCounts);

    return {
      userId: normalisedUserId,

      // Return newest order first without changing stored history.
      orderHistory: [...history].reverse(),

      favoriteCuisine,

      averageBudget:
        history.length > 0
          ? Math.round(totalBudget / history.length)
          : null,

      totalOrders: history.length
    };
  }

  /**
   * Suggests the user's favourite cuisine when the current
   * request does not contain a specific cuisine.
   */
  async suggestCuisineIfMissing(
    userId: string,
    requestedCuisine: string
  ): Promise<string | null> {
    const cuisine = this.normaliseCuisine(requestedCuisine);

    // The user already selected a cuisine.
    if (cuisine !== 'any') {
      return null;
    }

    const memory = await this.getMemory(userId);

    // Require at least two past orders before making a suggestion.
    if (
      memory.totalOrders >= 2 &&
      memory.favoriteCuisine
    ) {
      logger.debug(
        `Memory Agent suggested ${memory.favoriteCuisine} for ${userId}`
      );

      return memory.favoriteCuisine;
    }

    return null;
  }

  /**
   * Clears the memory for one user.
   */
  async clearMemory(userId: string): Promise<boolean> {
    const normalisedUserId = userId?.trim();

    if (!normalisedUserId) {
      throw new Error('User ID is required to clear memory.');
    }

    const deleted = this.store.delete(normalisedUserId);

    logger.debug(
      `Memory Agent cleared memory for ${normalisedUserId}: ${deleted}`
    );

    return deleted;
  }

  /**
   * Returns whether memory exists for a user.
   */
  async hasMemory(userId: string): Promise<boolean> {
    const normalisedUserId = userId?.trim();

    if (!normalisedUserId) {
      return false;
    }

    const history = this.store.get(normalisedUserId);

    return Boolean(history && history.length > 0);
  }

  /**
   * Converts cuisine names into a consistent format.
   *
   * Example:
   * "  biryani " becomes "Biryani".
   */
  private normaliseCuisine(cuisine?: string): string {
    if (!cuisine || !cuisine.trim()) {
      return 'any';
    }

    const trimmedCuisine = cuisine.trim();

    if (trimmedCuisine.toLowerCase() === 'any') {
      return 'any';
    }

    return trimmedCuisine
      .toLowerCase()
      .split(' ')
      .filter(Boolean)
      .map(
        word =>
          word.charAt(0).toUpperCase() +
          word.slice(1)
      )
      .join(' ');
  }

  /**
   * Makes sure the budget is a valid non-negative number.
   */
  private normaliseBudget(budget: number): number {
    const numericBudget = Number(budget);

    if (
      !Number.isFinite(numericBudget) ||
      numericBudget < 0
    ) {
      return 0;
    }

    return Math.round(numericBudget);
  }

  /**
   * Finds the most frequently ordered cuisine.
   */
  private findFavoriteCuisine(
    cuisineCounts: Record<string, number>
  ): string | null {
    const cuisines = Object.entries(cuisineCounts);

    if (cuisines.length === 0) {
      return null;
    }

    cuisines.sort((first, second) => {
      const countDifference = second[1] - first[1];

      if (countDifference !== 0) {
        return countDifference;
      }

      // Alphabetical ordering resolves equal counts consistently.
      return first[0].localeCompare(second[0]);
    });

    return cuisines[0][0];
  }
}