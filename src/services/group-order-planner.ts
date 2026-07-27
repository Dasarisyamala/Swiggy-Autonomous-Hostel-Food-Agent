import { FoodIntent } from './intent-parser';

import {
  RestaurantRecommendation
} from './group-recommendation-service';

import {
  MenuItem
} from '../data/restaurants';

export interface PlannedFoodItem {
  itemId: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  vegetarian: boolean;
  imageUrl: string;
}

export interface GroupOrderPlan {
  restaurantId: string;
  restaurantName: string;
  cuisines: string[];
  rating: number;
  deliveryTime: number;

  source?: 'swiggy' | 'local';
  distanceKm?: number;
  availabilityStatus?: string;
  isLiveSwiggy?: boolean;

  orderMode: string;
  eventName: string;
  eventDate: string;
  scheduledDeliveryTime: string;
  venue: string;

  groupSize: number;
  vegCount: number;
  nonVegCount: number;
  specialDietCount: number;
  flexibleCount: number;

  maximumCapacity: number;
  capacityRemaining: number;
  capacityAvailable: boolean;

  isBulkOrder: boolean;
  minimumBulkOrder: number;
  supportsScheduledOrders: boolean;

  items: PlannedFoodItem[];

  foodSubtotal: number;

  bulkDiscountPercentage: number;
  bulkDiscountAmount: number;

  amountAfterDiscount: number;

  gstPercentage: number;
  gstAmount: number;

  deliveryFee: number;
  grandTotal: number;

  budget: number;
  budgetPerPlate: number;
  finalCostPerPlate: number;

  budgetRemaining: number;
  withinBudget: boolean;

  matchLevel: string;
  confirmationRequired: boolean;

  warnings: string[];
}

export class GroupOrderPlanner {
  createPlans(
    intent: FoodIntent,
    recommendations: RestaurantRecommendation[]
  ): GroupOrderPlan[] {
    return recommendations
      .map(recommendation =>
        this.createRestaurantPlan(
          intent,
          recommendation
        )
      )
      .filter(
        (plan): plan is GroupOrderPlan =>
          plan !== null
      )
      .sort((first, second) => {
        /*
         * First show plans that are inside the budget.
         */
        if (
          first.withinBudget !==
          second.withinBudget
        ) {
          return first.withinBudget
            ? -1
            : 1;
        }

        /*
         * For event orders, prefer vendors with
         * more remaining capacity.
         */
        if (
          intent.orderMode ===
            'college_event' &&
          first.capacityRemaining !==
            second.capacityRemaining
        ) {
          return (
            second.capacityRemaining -
            first.capacityRemaining
          );
        }

        /*
         * Finally, show the lowest-cost plan first.
         */
        return (
          first.grandTotal -
          second.grandTotal
        );
      });
  }

  private createRestaurantPlan(
    intent: FoodIntent,
    recommendation: RestaurantRecommendation
  ): GroupOrderPlan | null {
    const restaurant =
      recommendation.restaurant;

    /*
     * Reject restaurants that cannot prepare enough
     * meals for the complete group.
     */
    if (
      intent.groupSize >
      restaurant.max_order_capacity
    ) {
      return null;
    }

    /*
     * Reject vendors that do not accept scheduled
     * orders when an event date or delivery time
     * was provided.
     */
    const isScheduledOrder =
      Boolean(intent.eventDate) ||
      Boolean(intent.deliveryTime);

    if (
      isScheduledOrder &&
      !restaurant.supports_scheduled_orders
    ) {
      return null;
    }

    const menuItems =
      restaurant.recommended_items;

    const vegetarianItems =
      menuItems.filter(
        item => item.vegetarian
      );

    const nonVegetarianItems =
      menuItems.filter(
        item => !item.vegetarian
      );

    const selectedItems:
      PlannedFoodItem[] = [];

    /*
     * Special-diet meals are temporarily counted
     * with vegetarian meals. A warning is added
     * because the vendor must confirm whether the
     * food is vegan, Jain, gluten-free, etc.
     */
    const totalVegetarianQuantity =
      intent.vegCount +
      intent.specialDietCount;

    if (
      totalVegetarianQuantity > 0
    ) {
      const vegItem =
        this.getCheapestItem(
          vegetarianItems
        );

      if (!vegItem) {
        return null;
      }

      selectedItems.push(
        this.createPlannedItem(
          vegItem,
          totalVegetarianQuantity
        )
      );
    }

    if (
      intent.nonVegCount > 0
    ) {
      const nonVegItem =
        this.getCheapestItem(
          nonVegetarianItems
        );

      if (!nonVegItem) {
        return null;
      }

      selectedItems.push(
        this.createPlannedItem(
          nonVegItem,
          intent.nonVegCount
        )
      );
    }

    if (
      intent.flexibleCount > 0
    ) {
      const cheapestItem =
        this.getCheapestItem(
          menuItems
        );

      if (!cheapestItem) {
        return null;
      }

      this.addOrMergeItem(
        selectedItems,
        cheapestItem,
        intent.flexibleCount
      );
    }

    const assignedQuantity =
      selectedItems.reduce(
        (total, item) =>
          total + item.quantity,
        0
      );

    /*
     * Make sure one food item is assigned to every
     * person in the group.
     */
    if (
      assignedQuantity <
      intent.groupSize
    ) {
      const remainingQuantity =
        intent.groupSize -
        assignedQuantity;

      const cheapestItem =
        this.getCheapestItem(
          menuItems
        );

      if (!cheapestItem) {
        return null;
      }

      this.addOrMergeItem(
        selectedItems,
        cheapestItem,
        remainingQuantity
      );
    }

    /*
     * Reject the plan if the calculated quantity
     * accidentally exceeds the vendor capacity.
     */
    const totalPlannedQuantity =
      selectedItems.reduce(
        (total, item) =>
          total + item.quantity,
        0
      );

    if (
      totalPlannedQuantity >
      restaurant.max_order_capacity
    ) {
      return null;
    }

    const foodSubtotal =
      this.roundMoney(
        selectedItems.reduce(
          (total, item) =>
            total +
            item.totalPrice,
          0
        )
      );

    /*
     * An order is treated as bulk when:
     * 1. The parser identifies a college event, or
     * 2. The quantity reaches the vendor's minimum
     *    bulk-order requirement.
     */
    const isBulkOrder =
      intent.orderMode ===
        'college_event' ||
      intent.groupSize >=
        restaurant.minimum_bulk_order;

    const bulkDiscountPercentage =
      isBulkOrder
        ? restaurant
            .bulk_discount_percentage
        : 0;

    const bulkDiscountAmount =
      this.roundMoney(
        foodSubtotal *
          (
            bulkDiscountPercentage /
            100
          )
      );

    const amountAfterDiscount =
      this.roundMoney(
        foodSubtotal -
        bulkDiscountAmount
      );

    const gstPercentage =
      restaurant.gst_percentage;

    const gstAmount =
      this.roundMoney(
        amountAfterDiscount *
          (gstPercentage / 100)
      );

    const deliveryFee =
      restaurant.delivery_fee;

    const grandTotal =
      this.roundMoney(
        amountAfterDiscount +
        gstAmount +
        deliveryFee
      );

    const budgetRemaining =
      this.roundMoney(
        intent.budget -
        grandTotal
      );

    const finalCostPerPlate =
      this.roundMoney(
        grandTotal /
        Math.max(
          1,
          intent.groupSize
        )
      );

    const capacityRemaining =
      Math.max(
        0,
        restaurant.max_order_capacity -
        intent.groupSize
      );

    const warnings =
      this.createWarnings(
        intent,
        restaurant.minimum_bulk_order,
        restaurant
          .supports_scheduled_orders,
        grandTotal
      );

    return {
      restaurantId:
        restaurant.id,

      restaurantName:
        restaurant.name,

      cuisines:
        restaurant.cuisines,

      rating:
        restaurant.rating,

      deliveryTime:
        restaurant.delivery_time,

      orderMode:
        intent.orderMode,

      eventName:
        intent.eventName,

      eventDate:
        intent.eventDate,

      scheduledDeliveryTime:
        intent.deliveryTime,

      venue:
        intent.venue,

      groupSize:
        intent.groupSize,

      vegCount:
        intent.vegCount,

      nonVegCount:
        intent.nonVegCount,

      specialDietCount:
        intent.specialDietCount,

      flexibleCount:
        intent.flexibleCount,

      maximumCapacity:
        restaurant.max_order_capacity,

      capacityRemaining,

      capacityAvailable: true,

      isBulkOrder,

      minimumBulkOrder:
        restaurant.minimum_bulk_order,

      supportsScheduledOrders:
        restaurant
          .supports_scheduled_orders,

      items:
        selectedItems,

      foodSubtotal,

      bulkDiscountPercentage,

      bulkDiscountAmount,

      amountAfterDiscount,

      gstPercentage,

      gstAmount,

      deliveryFee,

      grandTotal,

      budget:
        intent.budget,

      budgetPerPlate:
        intent.budgetPerPlate,

      finalCostPerPlate,

      budgetRemaining,

      withinBudget:
        grandTotal <=
        intent.budget,

      matchLevel:
        recommendation.matchLevel,

      confirmationRequired:
        true,

      warnings
    };
  }

  private createWarnings(
    intent: FoodIntent,
    minimumBulkOrder: number,
    supportsScheduledOrders: boolean,
    grandTotal: number
  ): string[] {
    const warnings: string[] = [];

    if (
      intent.specialDietCount > 0
    ) {
      warnings.push(
        `${intent.specialDietCount} special-diet meal(s) require vendor confirmation.`
      );
    }

    if (
      intent.orderMode ===
        'college_event' &&
      intent.groupSize <
        minimumBulkOrder
    ) {
      warnings.push(
        `This vendor's minimum bulk order is ${minimumBulkOrder} meals.`
      );
    }

    if (
      (
        intent.eventDate ||
        intent.deliveryTime
      ) &&
      !supportsScheduledOrders
    ) {
      warnings.push(
        'This vendor does not support scheduled orders.'
      );
    }

    if (
      grandTotal >
      intent.budget
    ) {
      warnings.push(
        `The plan exceeds the budget by ₹${this.roundMoney(
          grandTotal -
          intent.budget
        )}.`
      );
    }

    if (
      intent.orderMode ===
        'college_event' &&
      !intent.eventDate
    ) {
      warnings.push(
        'The event date has not been provided.'
      );
    }

    if (
      intent.orderMode ===
        'college_event' &&
      !intent.deliveryTime
    ) {
      warnings.push(
        'The scheduled delivery time has not been provided.'
      );
    }

    if (
      intent.orderMode ===
        'college_event' &&
      !intent.venue
    ) {
      warnings.push(
        'The event venue has not been provided.'
      );
    }

    return warnings;
  }

  private createPlannedItem(
    item: MenuItem,
    quantity: number
  ): PlannedFoodItem {
    return {
      itemId:
        item.id,

      itemName:
        item.name,

      quantity,

      unitPrice:
        item.price,

      totalPrice:
        this.roundMoney(
          item.price *
          quantity
        ),

      vegetarian:
        item.vegetarian,

      imageUrl:
        item.image_url
    };
  }

  private addOrMergeItem(
    selectedItems:
      PlannedFoodItem[],
    item: MenuItem,
    quantity: number
  ): void {
    const existingItem =
      selectedItems.find(
        selected =>
          selected.itemId ===
          item.id
      );

    if (existingItem) {
      existingItem.quantity +=
        quantity;

      existingItem.totalPrice =
        this.roundMoney(
          existingItem.quantity *
          existingItem.unitPrice
        );

      return;
    }

    selectedItems.push(
      this.createPlannedItem(
        item,
        quantity
      )
    );
  }

  private getCheapestItem(
    items: MenuItem[]
  ): MenuItem | null {
    if (
      items.length === 0
    ) {
      return null;
    }

    return [...items].sort(
      (first, second) =>
        first.price -
        second.price
    )[0];
  }

  private roundMoney(
    value: number
  ): number {
    return Math.round(
      value * 100
    ) / 100;
  }
}