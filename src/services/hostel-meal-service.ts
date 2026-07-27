import {
  FoodIntent,
  IntentParser
} from './intent-parser';

import {
  GroupRecommendationService,
  RestaurantRecommendation
} from './group-recommendation-service';

import {
  GroupOrderPlan,
  GroupOrderPlanner,
  PlannedFoodItem
} from './group-order-planner';

import {
  SwiggyMealService,
  SwiggyRestaurant,
  SwiggyMenuItem
} from './swiggy-meal-service';

export interface HostelMealResult {
  success: boolean;

  orderMode: FoodIntent['orderMode'];

  intent: FoodIntent;

  source?: 'swiggy' | 'local';

  requestedRestaurant?: string | null;

  restaurant?: SwiggyRestaurant;

  items?: SwiggyMenuItem[];

  recommendations: RestaurantRecommendation[];

  plans: GroupOrderPlan[];

  bestPlan: GroupOrderPlan | null;

  quotationRequired: boolean;
  approvalRequired: boolean;

  missingInformation: string[];

  message: string;

  error?: string;

  fallbackNotice?: string;
}

export class HostelMealService {
  private readonly intentParser = new IntentParser();

  private readonly recommendationService = new GroupRecommendationService();

  private readonly orderPlanner = new GroupOrderPlanner();

  private readonly swiggyMealService = new SwiggyMealService();

  async processRequest(query: string): Promise<HostelMealResult> {
    const cleanedQuery = query.trim();

    const parsedIntent = this.intentParser.parse(cleanedQuery);

    const intent = this.normaliseIntent(parsedIntent);

    const quotationRequired = intent.orderMode === 'college_event';
    const approvalRequired = intent.orderMode === 'college_event';
    const missingInformation = this.findMissingInformation(intent);

    // Rule 2 & 6: When preferredRestaurant is present and mode is student_group, bypass local recommendations
    if (intent.preferredRestaurant && intent.orderMode === 'student_group') {
      const swiggyResult = await this.swiggyMealService.searchMeal(
        intent.preferredRestaurant,
        intent.requestedDish || intent.dish || 'biryani',
        'Home',
        intent.vegCount > 0 ? 1 : 0
      );

      if (swiggyResult.success && swiggyResult.restaurant) {
        const plan = this.createSwiggyPlan(intent, swiggyResult.restaurant, swiggyResult.items);

        return {
          success: true,
          orderMode: intent.orderMode,
          intent,
          source: 'swiggy',
          requestedRestaurant: intent.preferredRestaurant,
          restaurant: swiggyResult.restaurant,
          items: swiggyResult.items,
          recommendations: [],
          plans: plan ? [plan] : [],
          bestPlan: plan,
          quotationRequired,
          approvalRequired,
          missingInformation,
          message: `Live Swiggy result found for ${swiggyResult.restaurant.name}.`
        };
      }

      // Rule 8: Do not silently fall back to Paradise Biryani when explicit restaurant cannot be found
      return {
        success: false,
        orderMode: intent.orderMode,
        intent,
        source: 'swiggy',
        requestedRestaurant: intent.preferredRestaurant,
        error: `${intent.preferredRestaurant} could not be found for your saved address.`,
        recommendations: [],
        plans: [],
        bestPlan: null,
        quotationRequired,
        approvalRequired,
        missingInformation,
        message: `${intent.preferredRestaurant} could not be found for your saved address.`
      };
    }

    // Try live Swiggy search for general student group requests if dish is specified
    if (intent.orderMode === 'student_group' && intent.requestedDish) {
      const swiggyResult = await this.swiggyMealService.searchMeal(
        intent.requestedDish,
        intent.requestedDish,
        'Home',
        intent.vegCount > 0 ? 1 : 0
      );

      if (swiggyResult.success && swiggyResult.restaurant) {
        const plan = this.createSwiggyPlan(intent, swiggyResult.restaurant, swiggyResult.items);
        if (plan) {
          return {
            success: true,
            orderMode: intent.orderMode,
            intent,
            source: 'swiggy',
            requestedRestaurant: intent.requestedDish,
            restaurant: swiggyResult.restaurant,
            items: swiggyResult.items,
            recommendations: [],
            plans: [plan],
            bestPlan: plan,
            quotationRequired,
            approvalRequired,
            missingInformation,
            message: `Live Swiggy result found for ${swiggyResult.restaurant.name}.`
          };
        }
      }
    }

    // Fallback to local recommendations (for college events, or when Swiggy MCP fails)
    const recommendations = this.recommendationService.recommend(intent);
    const plans = this.orderPlanner.createPlans(intent, recommendations);
    const bestPlan = plans.length > 0 ? plans[0] : null;

    // Mark local plans with local source
    const markedPlans = plans.map(p => ({
      ...p,
      source: 'local' as const
    }));

    return {
      success: markedPlans.length > 0,
      orderMode: intent.orderMode,
      intent,
      source: 'local',
      fallbackNotice: 'Local planning estimate — live Swiggy search unavailable.',
      recommendations,
      plans: markedPlans,
      bestPlan: markedPlans.length > 0 ? markedPlans[0] : null,
      quotationRequired,
      approvalRequired,
      missingInformation,
      message: this.createMessage(intent, markedPlans, missingInformation)
    };
  }

  private createSwiggyPlan(
    intent: FoodIntent,
    restaurant: SwiggyRestaurant,
    menuItems: SwiggyMenuItem[]
  ): GroupOrderPlan | null {
    const plannedItems: PlannedFoodItem[] = [];
    const groupSize = Math.max(1, intent.groupSize);

    if (menuItems.length > 0) {
      // Pick best matching dish
      const targetDish = (intent.requestedDish || intent.dish || 'biryani').toLowerCase();
      let matchedItem = menuItems.find(item => item.name.toLowerCase().includes(targetDish));
      if (!matchedItem) {
        matchedItem = menuItems[0];
      }

      plannedItems.push({
        itemId: matchedItem.itemId,
        itemName: matchedItem.name,
        quantity: groupSize,
        unitPrice: matchedItem.price,
        totalPrice: Math.round(matchedItem.price * groupSize * 100) / 100,
        vegetarian: Boolean(matchedItem.vegetarian),
        imageUrl: '/images/food/chicken-biryani.jpg'
      });
    }

    const foodSubtotal = plannedItems.reduce((acc, item) => acc + item.totalPrice, 0);
    const gstAmount = Math.round(foodSubtotal * 0.05 * 100) / 100;
    const deliveryFee = 30;
    const grandTotal = Math.round((foodSubtotal + gstAmount + deliveryFee) * 100) / 100;
    const budgetRemaining = Math.round((intent.budget - grandTotal) * 100) / 100;

    return {
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      cuisines: restaurant.cuisines || ['Biryani', 'Indian'],
      rating: restaurant.rating,
      deliveryTime: restaurant.deliveryTime,
      distanceKm: restaurant.distanceKm,
      availabilityStatus: restaurant.availabilityStatus,
      source: 'swiggy',
      isLiveSwiggy: true,

      orderMode: intent.orderMode,
      eventName: intent.eventName,
      eventDate: intent.eventDate,
      scheduledDeliveryTime: intent.deliveryTime,
      venue: intent.venue,

      groupSize,
      vegCount: intent.vegCount,
      nonVegCount: intent.nonVegCount,
      specialDietCount: intent.specialDietCount,
      flexibleCount: intent.flexibleCount,

      maximumCapacity: 500,
      capacityRemaining: 500 - groupSize,
      capacityAvailable: true,

      isBulkOrder: intent.orderMode === 'college_event',
      minimumBulkOrder: 1,
      supportsScheduledOrders: true,

      items: plannedItems,

      foodSubtotal,
      bulkDiscountPercentage: 0,
      bulkDiscountAmount: 0,
      amountAfterDiscount: foodSubtotal,

      gstPercentage: 5,
      gstAmount,
      deliveryFee,
      grandTotal,

      budget: intent.budget,
      budgetPerPlate: intent.budgetPerPlate,
      finalCostPerPlate: Math.round((grandTotal / groupSize) * 100) / 100,

      budgetRemaining,
      withinBudget: grandTotal <= intent.budget,

      matchLevel: 'exact-restaurant-mcp',
      confirmationRequired: true,
      warnings: []
    };
  }

  private normaliseIntent(intent: FoodIntent): FoodIntent {
    const vegCount = Math.max(0, intent.vegCount);
    const nonVegCount = Math.max(0, intent.nonVegCount);
    const specialDietCount = Math.max(0, intent.specialDietCount);
    const assignedCount = vegCount + nonVegCount + specialDietCount;

    const groupSize = Math.max(intent.groupSize, assignedCount, 1);
    const flexibleCount = Math.max(0, groupSize - assignedCount);

    const budget = Math.max(1, intent.budget);
    const budgetPerPlate =
      intent.budgetPerPlate > 0
        ? intent.budgetPerPlate
        : Math.round((budget / groupSize) * 100) / 100;

    return {
      ...intent,
      groupSize,
      budget,
      budgetPerPlate,
      vegCount,
      nonVegCount,
      specialDietCount,
      flexibleCount
    };
  }

  private findMissingInformation(intent: FoodIntent): string[] {
    if (intent.orderMode !== 'college_event') {
      return [];
    }

    const missing: string[] = [];
    if (!intent.eventName || intent.eventName === 'College Event') {
      missing.push('event name');
    }
    if (!intent.eventDate) {
      missing.push('event date');
    }
    if (!intent.deliveryTime) {
      missing.push('scheduled delivery time');
    }
    if (!intent.venue) {
      missing.push('venue');
    }
    if (!intent.contactPerson) {
      missing.push('contact person');
    }

    return missing;
  }

  private createMessage(
    intent: FoodIntent,
    plans: GroupOrderPlan[],
    missingInformation: string[]
  ): string {
    if (plans.length === 0) {
      return `No group order plan found for ${intent.groupSize} student(s) within ₹${intent.budget}.`;
    }

    const bestPlan = plans[0];
    return `Best option: ${bestPlan.restaurantName}. Final total ₹${bestPlan.grandTotal}.`;
  }
}