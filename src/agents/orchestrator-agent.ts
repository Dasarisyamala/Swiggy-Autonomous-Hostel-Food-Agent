import OpenAI from 'openai';
import { logger } from '../utils/logger';
import { RecommendationAgent } from './recommendation-agent';
import { BudgetAgent } from './budget-agent';
import { VoiceAgent } from './voice-agent';
import { AutomationAgent } from './automation-agent';
import { MemoryAgent } from './memory-agent';
import { broadcast } from '../services/socket-service';
import { LocationService } from '../services/location-service';
import { Coordinates } from '../utils/geo';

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

interface ParsedFoodIntent {
  primary_intent: string;
  budget: number;
  cuisine: string;
  dish: string;
  group_size: number;
  veg_count: number;
  non_veg_count: number;
  preference_unspecified_count: number;
  max_delivery_minutes: number | null;
  avoid_repeat: boolean;
  confirmation_required: boolean;
  source?: 'openai' | 'rule-based';
}

interface PlannedOrderItem {
  restaurant_name: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  vegetarian: boolean | null;
  image_url?: string;
}

const recommendationAgent = new RecommendationAgent();
const budgetAgent = new BudgetAgent();
const voiceAgent = new VoiceAgent();
const automationAgent = new AutomationAgent();
const memoryAgent = new MemoryAgent();
const locationService = new LocationService();

const openaiClient = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

export class OrchestratorAgent {
  async processUserIntent(request: OrchestratorRequest) {
    logger.info(`Orchestrator processing intent for user: ${request.userId}`);

    try {
      broadcast('agent_status', {
        agent: 'orchestrator',
        status: 'thinking',
        message: 'Understanding the hostel group order…'
      });

      const intent = await this.parseIntent(request.query);

      broadcast('agent_status', {
        agent: 'orchestrator',
        status: 'done',
        message: this.buildIntentSummary(intent),
        source: intent.source
      });

      const atoms = this.splitIntoAtoms(intent);
      const results = await this.executeAtoms(atoms, request);
      const aggregated = this.aggregateResults(results, intent);

      broadcast('agent_status', {
        agent: 'orchestrator',
        status: 'complete',
        message: aggregated.group_order_plan
          ? `Prepared a group order for ${intent.group_size} student(s)`
          : `Found ${aggregated.recommendations.length} options`
      });

      return {
        atoms,
        results: aggregated,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Error in orchestrator:', error);

      broadcast('agent_status', {
        agent: 'orchestrator',
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error'
      });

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

    const validated = this.validateWorkflow(request.workflow);

    if (!validated) {
      throw new Error('Workflow must include a trigger and an action');
    }

    return automationAgent.createWorkflow({
      ...request.workflow,
      userId: request.userId
    });
  }

  async listWorkflows(userId: string) {
    return automationAgent.listWorkflows(userId);
  }

  async getMemory(userId: string) {
    return memoryAgent.getMemory(userId);
  }

  async placeOrder(input: {
    userId: string;
    restaurantName: string;
    items: string[];
    amount: number;
  }) {
    const restaurant = recommendationAgent.findByName(input.restaurantName);
    const locations = locationService.getLocations(input.userId);
    const userLocation = locations.current || locations.hostel;

    return automationAgent.placeOrder({
      ...input,
      restaurantLocation: restaurant
        ? {
            latitude: restaurant.latitude,
            longitude: restaurant.longitude
          }
        : undefined,
      userLocation: userLocation
        ? {
            latitude: userLocation.latitude,
            longitude: userLocation.longitude
          }
        : undefined
    });
  }

  async listOrders(userId: string) {
    return automationAgent.listOrders(userId);
  }

  async updateCurrentLocation(
    userId: string,
    location: Coordinates,
    address?: string
  ) {
    return locationService.updateCurrentLocation(userId, location, address);
  }

  async setHostelLocation(
    userId: string,
    location: Coordinates,
    address?: string
  ) {
    return locationService.setHostelLocation(userId, location, address);
  }

  async getLocations(userId: string) {
    return locationService.getLocations(userId);
  }

  async getNearbyRestaurants(userId: string, radiusKm: number) {
    const locations = locationService.getLocations(userId);
    const origin = locations.current || locations.hostel;

    if (!origin) {
      throw new Error(
        'No location is available. Share your current or hostel location first.'
      );
    }

    return recommendationAgent.getNearby(
      {
        latitude: origin.latitude,
        longitude: origin.longitude
      },
      radiusKm
    );
  }

  private async parseIntent(query: string): Promise<ParsedFoodIntent> {
    logger.debug(`Parsing intent: ${query}`);

    if (openaiClient) {
      try {
        const result = await this.parseIntentWithOpenAI(query);

        return {
          ...this.normalizeIntent(result),
          source: 'openai'
        };
      } catch (error) {
        logger.warn(
          'OpenAI intent parsing failed. Using rule-based parsing:',
          error
        );
      }
    }

    return {
      ...this.parseIntentRuleBased(query),
      source: 'rule-based'
    };
  }

  private async parseIntentWithOpenAI(
    query: string
  ): Promise<Partial<ParsedFoodIntent>> {
    const completion = await openaiClient!.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0,
      messages: [
        {
          role: 'system',
          content:
            'Extract hostel food-ordering intent. Respond with ONLY valid JSON. ' +
            'Use exactly these keys: ' +
            '"primary_intent" (string), ' +
            '"budget" (number, total order budget in rupees), ' +
            '"cuisine" (string or "any"), ' +
            '"dish" (specific dish such as biryani, pizza or chicken, otherwise "any"), ' +
            '"group_size" (number), ' +
            '"veg_count" (number), ' +
            '"non_veg_count" (number), ' +
            '"max_delivery_minutes" (number or null), ' +
            '"avoid_repeat" (boolean), ' +
            '"confirmation_required" (boolean). ' +
            'Do not include markdown or explanations.'
        },
        {
          role: 'user',
          content: query
        }
      ]
    });

    const raw = completion.choices[0]?.message?.content || '{}';
    const cleaned = raw.replace(/```json|```/g, '').trim();

    return JSON.parse(cleaned);
  }

  private parseIntentRuleBased(query: string): ParsedFoodIntent {
    const lower = query.toLowerCase();

    const groupMatch =
      lower.match(
        /(?:for|serves?|feeding)\s*(\d+)\s*(?:students?|people|persons?|friends?|members?)/
      ) ||
      lower.match(
        /(\d+)\s*(?:students?|people|persons?|friends?|members?)/
      );

    const groupSize = groupMatch
      ? Math.max(1, Number.parseInt(groupMatch[1], 10))
      : 1;

    const budgetMatch =
      query.match(/(?:₹|rs\.?|rupees?)\s*(\d{2,5})/i) ||
      query.match(
        /(?:under|below|less than|budget(?:\s+of)?|maximum budget|max budget)\s*₹?\s*(\d{2,5})/i
      );

    const budget = budgetMatch
      ? Math.max(1, Number.parseInt(budgetMatch[1], 10))
      : groupSize * 200;

    const vegMatch = lower.match(
      /(\d+)\s*(?:students?|people|persons?|friends?)?\s*(?:want|need|prefer|are)?\s*(?:pure\s*)?(?:vegetarian|veg)\b/
    );

    const nonVegMatch = lower.match(
      /(\d+)\s*(?:students?|people|persons?|friends?)?\s*(?:want|need|prefer|are)?\s*(?:non[-\s]?veg(?:etarian)?|chicken|meat)\b/
    );

    let vegCount = vegMatch
      ? Math.max(0, Number.parseInt(vegMatch[1], 10))
      : 0;

    let nonVegCount = nonVegMatch
      ? Math.max(0, Number.parseInt(nonVegMatch[1], 10))
      : 0;

    if (
      vegCount === 0 &&
      nonVegCount === 0 &&
      /\b(?:vegetarian|veg)\b/.test(lower) &&
      !/\bnon[-\s]?veg/.test(lower)
    ) {
      vegCount = groupSize;
    }

    if (
      vegCount === 0 &&
      nonVegCount === 0 &&
      /\b(?:non[-\s]?veg(?:etarian)?|chicken|meat)\b/.test(lower)
    ) {
      nonVegCount = groupSize;
    }

    const deliveryMatch =
      lower.match(
        /(?:within|under|in|max(?:imum)?)\s*(\d{1,3})\s*(?:minutes?|mins?)/
      ) ||
      lower.match(
        /delivery(?:\s+time)?\s*(?:within|under|in|max)?\s*(\d{1,3})\s*(?:minutes?|mins?)/
      );

    const maxDeliveryMinutes = deliveryMatch
      ? Math.max(1, Number.parseInt(deliveryMatch[1], 10))
      : null;

    const dishKeywords = [
      'chicken biryani',
      'veg biryani',
      'fried rice',
      'chicken fries',
      'biryani',
      'pizza',
      'burger',
      'noodles',
      'dosa',
      'idli',
      'meals',
      'paneer',
      'chicken',
      'sandwich'
    ];

    const dish =
      dishKeywords.find(keyword => lower.includes(keyword)) || 'any';

    const cuisineKeywords: Record<string, string> = {
      chinese: 'Chinese',
      italian: 'Italian',
      pizza: 'Italian',
      'north indian': 'North Indian',
      'south indian': 'South Indian',
      coffee: 'Beverages',
      beverages: 'Beverages',
      snacks: 'Snacks'
    };

    let cuisine = 'any';

    for (const [keyword, mappedCuisine] of Object.entries(
      cuisineKeywords
    )) {
      if (lower.includes(keyword)) {
        cuisine = mappedCuisine;
        break;
      }
    }

    const avoidRepeat =
      lower.includes("don't repeat") ||
      lower.includes('do not repeat') ||
      lower.includes('avoid yesterday') ||
      lower.includes('not yesterday') ||
      lower.includes('different restaurant');

    return this.normalizeIntent({
      primary_intent: 'group_food_order',
      budget,
      cuisine,
      dish,
      group_size: groupSize,
      veg_count: vegCount,
      non_veg_count: nonVegCount,
      max_delivery_minutes: maxDeliveryMinutes,
      avoid_repeat: avoidRepeat,
      confirmation_required: true
    });
  }

  private normalizeIntent(
    input: Partial<ParsedFoodIntent>
  ): ParsedFoodIntent {
    let groupSize = this.toPositiveInteger(input.group_size, 1);
    let vegCount = this.toNonNegativeInteger(input.veg_count, 0);
    let nonVegCount = this.toNonNegativeInteger(
      input.non_veg_count,
      0
    );

    if (vegCount + nonVegCount > groupSize) {
      groupSize = vegCount + nonVegCount;
    }

    const preferenceUnspecifiedCount = Math.max(
      0,
      groupSize - vegCount - nonVegCount
    );

    const defaultBudget = groupSize * 200;

    return {
      primary_intent: input.primary_intent || 'group_food_order',
      budget: this.toPositiveNumber(input.budget, defaultBudget),
      cuisine: this.cleanText(input.cuisine, 'any'),
      dish: this.cleanText(input.dish, 'any'),
      group_size: groupSize,
      veg_count: vegCount,
      non_veg_count: nonVegCount,
      preference_unspecified_count: preferenceUnspecifiedCount,
      max_delivery_minutes:
        input.max_delivery_minutes === null ||
        input.max_delivery_minutes === undefined
          ? null
          : this.toPositiveInteger(
              input.max_delivery_minutes,
              30
            ),
      avoid_repeat: Boolean(input.avoid_repeat),
      confirmation_required:
        input.confirmation_required !== false
    };
  }

  private splitIntoAtoms(intent: ParsedFoodIntent): IntentAtom[] {
    return [
      {
        atom_id: `atom_${Date.now()}`,
        vertical: 'food',
        action: 'build_hostel_group_order',
        entities: intent,
        tool_chain: [
          'search_restaurants',
          'filter_dish_and_preferences',
          'filter_delivery_time',
          'optimize_group_budget',
          'prepare_confirmation'
        ],
        priority:
          intent.max_delivery_minutes !== null &&
          intent.max_delivery_minutes <= 25
            ? 'high'
            : 'standard',
        depends_on: null
      }
    ];
  }

  private async executeAtoms(
    atoms: IntentAtom[],
    request: OrchestratorRequest
  ): Promise<any[]> {
    logger.debug(`Executing ${atoms.length} atoms`);

    const results: any[] = [];

    for (const atom of atoms) {
      results.push(await this.executeAtom(atom, request));
    }

    return results;
  }

  private async executeAtom(
    atom: IntentAtom,
    request: OrchestratorRequest
  ): Promise<any> {
    logger.debug(`Executing atom: ${atom.atom_id}`);

    try {
      const intent = atom.entities as ParsedFoodIntent;
      const budget = intent.budget;

      let cuisine =
        intent.cuisine !== 'any' ? intent.cuisine : undefined;

      let usedMemory = false;

      if (!cuisine && intent.dish === 'any') {
        const suggested = await memoryAgent.suggestCuisineIfMissing(
          request.userId,
          intent.cuisine
        );

        if (suggested) {
          cuisine = suggested;
          usedMemory = true;

          broadcast('agent_status', {
            agent: 'memory',
            status: 'done',
            message: `Using your usual cuisine: ${suggested}`
          });
        }
      }

      broadcast('agent_status', {
        agent: 'recommendation',
        status: 'working',
        message:
          intent.dish !== 'any'
            ? `Searching for ${intent.dish}…`
            : `Searching restaurants${cuisine ? ` for ${cuisine}` : ''}…`
      });

      const storedLocations = locationService.getLocations(
        request.userId
      );

      const effectiveLocation: Coordinates | undefined =
        request.context?.location ||
        storedLocations.current ||
        storedLocations.hostel ||
        undefined;

      const recommendation =
        await recommendationAgent.generateRecommendations({
          budget,
          cuisine,
          userId: request.userId,
          location: effectiveLocation
        });

      const filteredRestaurants = this.filterRestaurantsForIntent(
        recommendation.recommendations,
        intent
      );

      broadcast('agent_status', {
        agent: 'recommendation',
        status: 'done',
        message: `Found ${filteredRestaurants.length} matching restaurants`
      });

      broadcast('agent_status', {
        agent: 'budget',
        status: 'working',
        message: `Building a ₹${budget} plan for ${intent.group_size} student(s)…`
      });

      const budgetAnalysis = await budgetAgent.optimizeBudget({
        restaurants: filteredRestaurants,
        budget,
        items: []
      });

      const optimizedRestaurants =
        budgetAnalysis.optimized_selection || [];

      const groupOrderPlan = this.buildGroupOrderPlan(
        optimizedRestaurants,
        intent
      );

      broadcast('agent_status', {
        agent: 'budget',
        status: 'done',
        message: groupOrderPlan
          ? groupOrderPlan.within_budget
            ? `Plan total ₹${groupOrderPlan.grand_total}`
            : `Closest plan is ₹${groupOrderPlan.grand_total}, above budget`
          : 'Could not build a complete group plan'
      });

      await memoryAgent.recordOrder(request.userId, {
        query: request.query,
        cuisine: cuisine || intent.dish || 'any',
        budget,
        timestamp: new Date().toISOString()
      });

      return {
        atom_id: atom.atom_id,
        status: 'success',
        data: {
          restaurants: optimizedRestaurants,
          group_order_plan: groupOrderPlan,
          intent,
          budget_used: budget,
          savings_possible: budgetAnalysis.savings_possible,
          used_memory: usedMemory,
          confirmation_required: intent.confirmation_required
        }
      };
    } catch (error) {
      logger.error(`Error executing atom ${atom.atom_id}:`, error);

      broadcast('agent_status', {
        agent: 'orchestrator',
        status: 'error',
        message:
          error instanceof Error ? error.message : 'Unknown error'
      });

      return {
        atom_id: atom.atom_id,
        status: 'error',
        error:
          error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private filterRestaurantsForIntent(
    restaurants: any[],
    intent: ParsedFoodIntent
  ): any[] {
    if (!Array.isArray(restaurants)) {
      return [];
    }

    const requestedDish = intent.dish.toLowerCase();
    const requestedCuisine = intent.cuisine.toLowerCase();

    return restaurants.filter(restaurant => {
      const deliveryMinutes = this.getDeliveryMinutes(restaurant);

      if (
        intent.max_delivery_minutes !== null &&
        deliveryMinutes !== null &&
        deliveryMinutes > intent.max_delivery_minutes
      ) {
        return false;
      }

      const cuisines = Array.isArray(restaurant.cuisines)
        ? restaurant.cuisines.map((value: unknown) =>
            String(value).toLowerCase()
          )
        : [];

      if (
        requestedCuisine !== 'any' &&
        !cuisines.some((value: string) =>
          value.includes(requestedCuisine)
        )
      ) {
        return false;
      }

      if (requestedDish === 'any') {
        return true;
      }

      const items = this.getRestaurantItems(restaurant);

      const dishFoundInItems = items.some(item => {
        const searchableText = [
          item.name,
          item.description,
          item.category
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        return searchableText.includes(requestedDish);
      });

      const dishFoundInCuisine = cuisines.some((value: string) =>
        value.includes(requestedDish)
      );

      return dishFoundInItems || dishFoundInCuisine;
    });
  }

  private buildGroupOrderPlan(
    restaurants: any[],
    intent: ParsedFoodIntent
  ): any | null {
    if (!Array.isArray(restaurants) || restaurants.length === 0) {
      return null;
    }

    const singleRestaurantPlans = restaurants
      .map(restaurant =>
        this.buildSingleRestaurantPlan(restaurant, intent)
      )
      .filter((plan): plan is any => Boolean(plan))
      .sort((first, second) => {
        if (first.within_budget !== second.within_budget) {
          return first.within_budget ? -1 : 1;
        }

        return first.grand_total - second.grand_total;
      });

    if (singleRestaurantPlans.length > 0) {
      return singleRestaurantPlans[0];
    }

    return this.buildMultiRestaurantPlan(restaurants, intent);
  }

  private buildSingleRestaurantPlan(
    restaurant: any,
    intent: ParsedFoodIntent
  ): any | null {
    const items = this.getRestaurantItems(restaurant);

    if (items.length === 0) {
      return null;
    }

    const vegItems = items.filter(
      item => this.getVegetarianStatus(item) === true
    );

    const nonVegItems = items.filter(
      item => this.getVegetarianStatus(item) === false
    );

    const allItems = [...items].sort(
      (first, second) =>
        this.getItemPrice(first) - this.getItemPrice(second)
    );

    const selected: PlannedOrderItem[] = [];

    if (intent.veg_count > 0) {
      const vegChoice = this.getCheapestItem(vegItems);

      if (!vegChoice) {
        return null;
      }

      selected.push(
        this.createPlannedItem(
          restaurant,
          vegChoice,
          intent.veg_count
        )
      );
    }

    if (intent.non_veg_count > 0) {
      const nonVegChoice = this.getCheapestItem(nonVegItems);

      if (!nonVegChoice) {
        return null;
      }

      selected.push(
        this.createPlannedItem(
          restaurant,
          nonVegChoice,
          intent.non_veg_count
        )
      );
    }

    if (intent.preference_unspecified_count > 0) {
      const anyChoice = this.getCheapestItem(allItems);

      if (!anyChoice) {
        return null;
      }

      selected.push(
        this.createPlannedItem(
          restaurant,
          anyChoice,
          intent.preference_unspecified_count
        )
      );
    }

    const subtotal = selected.reduce(
      (sum, item) => sum + item.line_total,
      0
    );

    const deliveryFee = this.getDeliveryFee(restaurant);
    const grandTotal = subtotal + deliveryFee;

    return {
      plan_type: 'single_restaurant',
      restaurant_count: 1,
      restaurants: [restaurant.name],
      items: selected,
      group_size: intent.group_size,
      subtotal,
      delivery_fee: deliveryFee,
      grand_total: grandTotal,
      budget: intent.budget,
      budget_remaining: intent.budget - grandTotal,
      within_budget: grandTotal <= intent.budget,
      estimated_delivery_minutes:
        this.getDeliveryMinutes(restaurant),
      confirmation_required: intent.confirmation_required,
      message:
        grandTotal <= intent.budget
          ? 'Best hostel group order is ready for confirmation.'
          : 'This is the closest matching plan, but it is above budget.'
    };
  }

  private buildMultiRestaurantPlan(
    restaurants: any[],
    intent: ParsedFoodIntent
  ): any | null {
    const candidates = restaurants.flatMap(restaurant =>
      this.getRestaurantItems(restaurant).map(item => ({
        restaurant,
        item,
        price: this.getItemPrice(item),
        vegetarian: this.getVegetarianStatus(item)
      }))
    );

    if (candidates.length === 0) {
      return null;
    }

    const selected: PlannedOrderItem[] = [];

    if (intent.veg_count > 0) {
      const candidate = candidates
        .filter(item => item.vegetarian === true)
        .sort((a, b) => a.price - b.price)[0];

      if (!candidate) {
        return null;
      }

      selected.push(
        this.createPlannedItem(
          candidate.restaurant,
          candidate.item,
          intent.veg_count
        )
      );
    }

    if (intent.non_veg_count > 0) {
      const candidate = candidates
        .filter(item => item.vegetarian === false)
        .sort((a, b) => a.price - b.price)[0];

      if (!candidate) {
        return null;
      }

      selected.push(
        this.createPlannedItem(
          candidate.restaurant,
          candidate.item,
          intent.non_veg_count
        )
      );
    }

    if (intent.preference_unspecified_count > 0) {
      const candidate = [...candidates].sort(
        (a, b) => a.price - b.price
      )[0];

      selected.push(
        this.createPlannedItem(
          candidate.restaurant,
          candidate.item,
          intent.preference_unspecified_count
        )
      );
    }

    const restaurantNames = Array.from(
      new Set(selected.map(item => item.restaurant_name))
    );

    const selectedRestaurants = restaurants.filter(restaurant =>
      restaurantNames.includes(restaurant.name)
    );

    const subtotal = selected.reduce(
      (sum, item) => sum + item.line_total,
      0
    );

    const deliveryFee = selectedRestaurants.reduce(
      (sum, restaurant) =>
        sum + this.getDeliveryFee(restaurant),
      0
    );

    const deliveryTimes = selectedRestaurants
      .map(restaurant => this.getDeliveryMinutes(restaurant))
      .filter(
        (value): value is number => value !== null
      );

    const grandTotal = subtotal + deliveryFee;

    return {
      plan_type: 'multiple_restaurants',
      restaurant_count: restaurantNames.length,
      restaurants: restaurantNames,
      items: selected,
      group_size: intent.group_size,
      subtotal,
      delivery_fee: deliveryFee,
      grand_total: grandTotal,
      budget: intent.budget,
      budget_remaining: intent.budget - grandTotal,
      within_budget: grandTotal <= intent.budget,
      estimated_delivery_minutes:
        deliveryTimes.length > 0
          ? Math.max(...deliveryTimes)
          : null,
      confirmation_required: intent.confirmation_required,
      message:
        grandTotal <= intent.budget
          ? 'A mixed group order is ready for confirmation.'
          : 'The closest mixed group order is above budget.'
    };
  }

  private createPlannedItem(
    restaurant: any,
    item: any,
    quantity: number
  ): PlannedOrderItem {
    const unitPrice = this.getItemPrice(item);

    return {
      restaurant_name: restaurant.name,
      item_name: item.name,
      quantity,
      unit_price: unitPrice,
      line_total: unitPrice * quantity,
      vegetarian: this.getVegetarianStatus(item),
      image_url: item.image_url || item.imageUrl
    };
  }

  private getRestaurantItems(restaurant: any): any[] {
    if (Array.isArray(restaurant.recommended_items)) {
      return restaurant.recommended_items;
    }

    if (Array.isArray(restaurant.menu)) {
      return restaurant.menu;
    }

    if (Array.isArray(restaurant.items)) {
      return restaurant.items;
    }

    return [];
  }

  private getCheapestItem(items: any[]): any | null {
    if (!Array.isArray(items) || items.length === 0) {
      return null;
    }

    return [...items].sort(
      (first, second) =>
        this.getItemPrice(first) - this.getItemPrice(second)
    )[0];
  }

  private getItemPrice(item: any): number {
    const value = Number(
      item?.price ?? item?.amount ?? item?.cost ?? 0
    );

    return Number.isFinite(value) ? Math.max(0, value) : 0;
  }

  private getDeliveryFee(restaurant: any): number {
    const value = Number(
      restaurant?.delivery_fee ??
        restaurant?.deliveryFee ??
        0
    );

    return Number.isFinite(value) ? Math.max(0, value) : 0;
  }

  private getDeliveryMinutes(restaurant: any): number | null {
    const value = Number(
      restaurant?.estimated_delivery_minutes ??
        restaurant?.delivery_time ??
        restaurant?.deliveryTime
    );

    return Number.isFinite(value) && value > 0
      ? value
      : null;
  }

  private getVegetarianStatus(item: any): boolean | null {
    if (typeof item?.vegetarian === 'boolean') {
      return item.vegetarian;
    }

    if (typeof item?.isVeg === 'boolean') {
      return item.isVeg;
    }

    if (typeof item?.is_veg === 'boolean') {
      return item.is_veg;
    }

    const text = `${item?.name || ''} ${item?.description || ''}`
      .toLowerCase();

    if (
      /\b(chicken|mutton|fish|egg|prawn|meat|non[-\s]?veg)\b/.test(
        text
      )
    ) {
      return false;
    }

    if (
      /\b(veg|vegetarian|paneer|idli|dosa|dal|mushroom)\b/.test(
        text
      )
    ) {
      return true;
    }

    return null;
  }

  private buildIntentSummary(intent: ParsedFoodIntent): string {
    const preferenceParts: string[] = [];

    if (intent.veg_count > 0) {
      preferenceParts.push(`${intent.veg_count} veg`);
    }

    if (intent.non_veg_count > 0) {
      preferenceParts.push(`${intent.non_veg_count} non-veg`);
    }

    if (intent.preference_unspecified_count > 0) {
      preferenceParts.push(
        `${intent.preference_unspecified_count} flexible`
      );
    }

    const dishOrCuisine =
      intent.dish !== 'any'
        ? intent.dish
        : intent.cuisine !== 'any'
          ? intent.cuisine
          : 'any food';

    return (
      `${intent.group_size} student(s), ${dishOrCuisine}, ` +
      `${preferenceParts.join(', ')}, budget ₹${intent.budget}` +
      (intent.max_delivery_minutes
        ? `, delivery within ${intent.max_delivery_minutes} min`
        : '')
    );
  }

  private aggregateResults(
    results: any[],
    intent: ParsedFoodIntent
  ): any {
    logger.debug('Aggregating results');

    const successfulResults = results.filter(
      result => result.status === 'success'
    );

    const allRestaurants = successfulResults.flatMap(
      result => result.data.restaurants || []
    );

    const groupOrderPlan =
      successfulResults.find(
        result => result.data.group_order_plan
      )?.data.group_order_plan || null;

    return {
      recommendations: allRestaurants,
      group_order_plan: groupOrderPlan,
      parsed_intent: intent,
      confirmation_required: intent.confirmation_required,
      budget_optimized: true,
      total_results: allRestaurants.length
    };
  }

  private toPositiveInteger(
    value: unknown,
    fallback: number
  ): number {
    const numberValue = Number(value);

    if (!Number.isFinite(numberValue) || numberValue <= 0) {
      return fallback;
    }

    return Math.floor(numberValue);
  }

  private toNonNegativeInteger(
    value: unknown,
    fallback: number
  ): number {
    const numberValue = Number(value);

    if (!Number.isFinite(numberValue) || numberValue < 0) {
      return fallback;
    }

    return Math.floor(numberValue);
  }

  private toPositiveNumber(
    value: unknown,
    fallback: number
  ): number {
    const numberValue = Number(value);

    if (!Number.isFinite(numberValue) || numberValue <= 0) {
      return fallback;
    }

    return numberValue;
  }

  private cleanText(
    value: unknown,
    fallback: string
  ): string {
    const text = String(value || '').trim();

    return text || fallback;
  }

  private validateWorkflow(workflow: any): boolean {
    return Boolean(
      workflow &&
        workflow.trigger &&
        workflow.action
    );
  }
}