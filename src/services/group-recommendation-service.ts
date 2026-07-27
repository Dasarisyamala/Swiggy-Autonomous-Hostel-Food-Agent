import {
  MenuItem,
  Restaurant,
  restaurants
} from '../data/restaurants';

import { FoodIntent } from './intent-parser';

export type MatchLevel =
  | 'exact-dish'
  | 'matching-cuisine'
  | 'budget-fallback';

export interface RestaurantRecommendation {
  restaurant: Restaurant;
  matchedItems: MenuItem[];
  matchLevel: MatchLevel;
  estimatedFoodCost: number;
  estimatedTotal: number;
  budgetRemaining: number;
}

export class GroupRecommendationService {
  recommend(intent: FoodIntent): RestaurantRecommendation[] {
    const groupSize = Math.max(
      intent.groupSize,
      intent.vegCount + intent.nonVegCount,
      1
    );

    const deliveryFiltered = restaurants.filter(
      restaurant =>
        intent.maxDeliveryMinutes === null ||
        restaurant.delivery_time <=
          intent.maxDeliveryMinutes
    );

    const exactDishMatches =
      this.findExactDishMatches(
        deliveryFiltered,
        intent,
        groupSize
      );

    if (exactDishMatches.length > 0) {
      return this.sortRecommendations(
        exactDishMatches
      );
    }

    const cuisineMatches =
      this.findCuisineMatches(
        deliveryFiltered,
        intent,
        groupSize
      );

    if (cuisineMatches.length > 0) {
      return this.sortRecommendations(
        cuisineMatches
      );
    }

    const fallbackMatches =
      this.findBudgetFallbacks(
        deliveryFiltered,
        intent,
        groupSize
      );

    return this.sortRecommendations(
      fallbackMatches
    );
  }

  private findExactDishMatches(
    availableRestaurants: Restaurant[],
    intent: FoodIntent,
    groupSize: number
  ): RestaurantRecommendation[] {
    if (intent.dish === 'any') {
      return [];
    }

    const requestedDish =
      intent.dish.toLowerCase();

    return availableRestaurants
      .map(restaurant => {
        const matchedItems =
          restaurant.recommended_items.filter(
            item =>
              this.getItemSearchText(item).includes(
                requestedDish
              )
          );

        return this.createRecommendation(
          restaurant,
          matchedItems,
          'exact-dish',
          intent,
          groupSize
        );
      })
      .filter(
        (
          recommendation
        ): recommendation is RestaurantRecommendation =>
          recommendation !== null
      );
  }

  private findCuisineMatches(
    availableRestaurants: Restaurant[],
    intent: FoodIntent,
    groupSize: number
  ): RestaurantRecommendation[] {
    if (intent.cuisine === 'any') {
      return [];
    }

    const requestedCuisine =
      intent.cuisine.toLowerCase();

    return availableRestaurants
      .filter(restaurant =>
        restaurant.cuisines.some(cuisine =>
          cuisine
            .toLowerCase()
            .includes(requestedCuisine)
        )
      )
      .map(restaurant =>
        this.createRecommendation(
          restaurant,
          restaurant.recommended_items,
          'matching-cuisine',
          intent,
          groupSize
        )
      )
      .filter(
        (
          recommendation
        ): recommendation is RestaurantRecommendation =>
          recommendation !== null
      );
  }

  private findBudgetFallbacks(
    availableRestaurants: Restaurant[],
    intent: FoodIntent,
    groupSize: number
  ): RestaurantRecommendation[] {
    return availableRestaurants
      .map(restaurant =>
        this.createRecommendation(
          restaurant,
          restaurant.recommended_items,
          'budget-fallback',
          intent,
          groupSize
        )
      )
      .filter(
        (
          recommendation
        ): recommendation is RestaurantRecommendation =>
          recommendation !== null
      );
  }

  private createRecommendation(
    restaurant: Restaurant,
    items: MenuItem[],
    matchLevel: MatchLevel,
    intent: FoodIntent,
    groupSize: number
  ): RestaurantRecommendation | null {
    const suitableItems =
      this.filterByPreferences(items, intent);

    if (suitableItems.length === 0) {
      return null;
    }

    const cheapestPrice = Math.min(
      ...suitableItems.map(item => item.price)
    );

    const estimatedFoodCost =
      cheapestPrice * groupSize;

    const estimatedTotal =
      estimatedFoodCost +
      restaurant.delivery_fee;

    if (estimatedTotal > intent.budget) {
      return null;
    }

    return {
      restaurant,
      matchedItems: suitableItems,
      matchLevel,
      estimatedFoodCost,
      estimatedTotal,
      budgetRemaining:
        intent.budget - estimatedTotal
    };
  }

  private filterByPreferences(
    items: MenuItem[],
    intent: FoodIntent
  ): MenuItem[] {
    const needsVeg = intent.vegCount > 0;
    const needsNonVeg =
      intent.nonVegCount > 0;

    if (needsVeg && needsNonVeg) {
      const hasVeg = items.some(
        item => item.vegetarian
      );

      const hasNonVeg = items.some(
        item => !item.vegetarian
      );

      return hasVeg && hasNonVeg
        ? items
        : [];
    }

    if (needsVeg) {
      return items.filter(
        item => item.vegetarian
      );
    }

    if (needsNonVeg) {
      return items.filter(
        item => !item.vegetarian
      );
    }

    return items;
  }

  private getItemSearchText(
    item: MenuItem
  ): string {
    return [
      item.name,
      item.description,
      item.category
    ]
      .join(' ')
      .toLowerCase();
  }

  private sortRecommendations(
    recommendations: RestaurantRecommendation[]
  ): RestaurantRecommendation[] {
    return recommendations
      .sort((first, second) => {
        if (
          first.estimatedTotal !==
          second.estimatedTotal
        ) {
          return (
            first.estimatedTotal -
            second.estimatedTotal
          );
        }

        return (
          second.restaurant.rating -
          first.restaurant.rating
        );
      })
      .slice(0, 3);
  }
}