import { MCPClient } from '../mcp/client';
import { logger } from '../utils/logger';

export interface SwiggyRestaurant {
  id: string;
  name: string;
  rating: number;
  distanceKm: number;
  deliveryTime: number;
  availabilityStatus: string;
  cuisines?: string[];
}

export interface SwiggyMenuItem {
  itemId: string;
  name: string;
  price: number;
  rating: string | number;
  totalRatings?: string | number;
  available: boolean;
  vegetarian?: boolean;
  hasAddons?: boolean;
  hasVariants?: boolean;
  imageUrl?: string;
}

export interface SwiggyMealResult {
  success: boolean;
  source: 'swiggy';
  requestedRestaurant: string;
  restaurant?: SwiggyRestaurant;
  items: SwiggyMenuItem[];
  error?: string;
  plan?: any;
}

function readToolPayload(result: any): any {
  if (!result) return null;
  if (result.structuredContent) {
    return result.structuredContent;
  }

  const textItem = result.content?.find(
    (item: any) => item?.type === 'text' && typeof item?.text === 'string'
  );

  if (textItem) {
    try {
      return JSON.parse(textItem.text);
    } catch {
      return textItem.text;
    }
  }

  return result;
}

function findAddressList(value: any): any[] {
  if (!value || typeof value !== 'object') {
    return [];
  }

  if (Array.isArray(value)) {
    const addresses = value.filter(
      item =>
        item &&
        typeof item === 'object' &&
        ('addressId' in item ||
          'address_id' in item ||
          ('id' in item &&
            ('addressLine' in item || 'addressTag' in item || 'addressCategory' in item)))
    );

    if (addresses.length > 0) {
      return addresses;
    }
  }

  for (const child of Object.values(value)) {
    const found = findAddressList(child);
    if (found.length > 0) {
      return found;
    }
  }

  return [];
}

function isRestaurant(item: any): boolean {
  if (!item || typeof item !== 'object') {
    return false;
  }

  const hasRestaurantId =
    'restaurantId' in item ||
    'restaurant_id' in item ||
    'id' in item;

  const hasRestaurantInformation =
    'availabilityStatus' in item ||
    'distanceKm' in item ||
    'deliveryTime' in item ||
    'deliveryTimeMinutes' in item ||
    'avgRating' in item ||
    'rating' in item ||
    'cuisines' in item ||
    'name' in item ||
    'restaurantName' in item;

  return hasRestaurantId && hasRestaurantInformation;
}

function findRestaurantList(value: any): any[] {
  if (!value || typeof value !== 'object') {
    return [];
  }

  if (Array.isArray(value)) {
    const restaurants = value.filter(isRestaurant);
    if (restaurants.length > 0) {
      return restaurants;
    }
  }

  for (const child of Object.values(value)) {
    const found = findRestaurantList(child);
    if (found.length > 0) {
      return found;
    }
  }

  return [];
}

function findMenuItems(value: any): any[] {
  if (!value || typeof value !== 'object') {
    return [];
  }

  if (Array.isArray(value)) {
    const menuItems = value.filter(
      item =>
        item &&
        typeof item === 'object' &&
        (
          'name' in item ||
          'itemName' in item ||
          'dishName' in item
        ) &&
        (
          'id' in item ||
          'itemId' in item ||
          'menuItemId' in item ||
          'menu_item_id' in item
        ) &&
        (
          'price' in item ||
          'defaultPrice' in item ||
          'isVeg' in item ||
          'hasAddons' in item ||
          'hasVariants' in item ||
          'variations' in item ||
          'variantsV2' in item ||
          'description' in item
        )
    );

    if (menuItems.length > 0) {
      return menuItems;
    }
  }

  for (const child of Object.values(value)) {
    const found = findMenuItems(child);

    if (found.length > 0) {
      return found;
    }
  }

  return [];
}

function findBestRestaurantMatch(candidates: any[], preferredName: string): any | null {
  if (!candidates || candidates.length === 0) return null;

  const normalizedQuery = preferredName.toLowerCase().trim();

  // Explicit preference for Silver Dum Biryani - Original (restaurantId 68615)
  if (normalizedQuery.includes('silver')) {
    const originalMatch = candidates.find(r => {
      const id = String(r.restaurantId || r.restaurant_id || r.id || '');
      const name = String(r.name || r.restaurantName || '').toLowerCase();
      return id === '68615' || (name.includes('silver') && name.includes('original'));
    });
    if (originalMatch) return originalMatch;
  }

  // 1. Exact match (case insensitive)
  let best = candidates.find(r => {
    const rName = String(r.name || r.restaurantName || '').toLowerCase().trim();
    return rName === normalizedQuery;
  });
  if (best) return best;

  // 2. Candidate name contains full query string and "original"
  best = candidates.find(r => {
    const rName = String(r.name || r.restaurantName || '').toLowerCase().trim();
    return rName.includes(normalizedQuery) && rName.includes('original');
  });
  if (best) return best;

  // 3. Candidate name contains full query string
  best = candidates.find(r => {
    const rName = String(r.name || r.restaurantName || '').toLowerCase().trim();
    return rName.includes(normalizedQuery);
  });
  if (best) return best;

  // 4. Query string contains candidate name without "- original"
  best = candidates.find(r => {
    const rName = String(r.name || r.restaurantName || '').toLowerCase().replace(/\s*-\s*original/gi, '').trim();
    return rName.length > 3 && (normalizedQuery === rName || normalizedQuery.includes(rName));
  });
  if (best) return best;

  // 5. Highest word overlap score
  let maxScore = -1;
  let topCandidate = null;
  const queryWords = normalizedQuery.split(/\s+/).filter(w => w.length > 1);

  for (const r of candidates) {
    const rName = String(r.name || r.restaurantName || '').toLowerCase().trim();
    const rWords = rName.split(/\s+/);
    let score = 0;
    for (const word of queryWords) {
      if (rWords.some(rw => rw.includes(word) || word.includes(rw))) {
        score++;
      }
    }

    if (normalizedQuery.includes('silver') && rName.includes('silver')) {
      score += 5;
    }

    if (score > maxScore) {
      maxScore = score;
      topCandidate = r;
    }
  }

  return topCandidate || candidates[0];
}

export class SwiggyMealService {
  private client: MCPClient | null = null;

  private async getClient(): Promise<MCPClient> {
    if (!this.client) {
      this.client = new MCPClient();
    }
    await this.client.connect();
    return this.client;
  }

  async searchMeal(
    preferredRestaurant: string,
    requestedDish: string,
    addressTag = 'Home',
    vegFilter: 0 | 1 = 0
  ): Promise<SwiggyMealResult> {
    const cleanRestaurant = preferredRestaurant
      .trim()
      .replace(/\bdhum\b/gi, 'dum')
      .replace(/\bbiriyani\b/gi, 'biryani');

    const cleanDish = requestedDish
      .trim()
      .replace(/\bdhum\b/gi, 'dum')
      .replace(/\bbiriyani\b/gi, 'biryani');

    logger.info(
      `Starting Swiggy MCP search for restaurant "${cleanRestaurant}" and dish "${cleanDish}"`
    );

    try {
      const client = await this.getClient();

      // Step 1: Get saved addresses
      const addressResult = await client.getAddresses();
      const addressPayload = readToolPayload(addressResult);
      const addresses = findAddressList(addressPayload);

      if (addresses.length === 0) {
        throw new Error('No saved Swiggy delivery addresses found.');
      }

      const selectedAddress =
        addresses.find(
          addr =>
            String(addr.addressTag || addr.addressCategory || '')
              .toLowerCase() === addressTag.toLowerCase()
        ) || addresses[0];

      const addressId =
        selectedAddress.addressId ||
        selectedAddress.address_id ||
        selectedAddress.id;

      if (!addressId) {
        throw new Error('Selected Swiggy address contains no address ID.');
      }

      // Step 2: Search restaurants using preferredRestaurant
      let restaurantQuery = cleanRestaurant;
      if (!cleanRestaurant.toLowerCase().includes('restaurant')) {
        restaurantQuery = `${cleanRestaurant} restaurant`;
      }

      let searchResult = await client.searchRestaurants(
        String(addressId),
        restaurantQuery
      );

      let searchPayload = readToolPayload(searchResult);
      let restaurantsList = findRestaurantList(searchPayload);

      if (restaurantsList.length === 0 && restaurantQuery !== cleanRestaurant) {
        searchResult = await client.searchRestaurants(
          String(addressId),
          cleanRestaurant
        );
        searchPayload = readToolPayload(searchResult);
        restaurantsList = findRestaurantList(searchPayload);
      }

      if (restaurantsList.length === 0) {
        return {
          success: false,
          source: 'swiggy',
          requestedRestaurant: preferredRestaurant,
          items: [],
          error: `${preferredRestaurant} could not be found for your saved address.`
        };
      }

      // Filter OPEN restaurants
      const openRestaurants = restaurantsList.filter(
        r => String(r.availabilityStatus || '').toUpperCase() === 'OPEN'
      );

      const candidates = openRestaurants.length > 0 ? openRestaurants : restaurantsList;

      const matchedRestaurant = findBestRestaurantMatch(candidates, cleanRestaurant);

      if (!matchedRestaurant) {
        return {
          success: false,
          source: 'swiggy',
          requestedRestaurant: preferredRestaurant,
          items: [],
          error: `${preferredRestaurant} is currently closed or unavailable for your address.`
        };
      }

      const restaurantId = String(
        matchedRestaurant.restaurantId ||
          matchedRestaurant.restaurant_id ||
          matchedRestaurant.id
      );

      const restaurantName = String(
        matchedRestaurant.name || matchedRestaurant.restaurantName || cleanRestaurant
      );

      const formattedRestaurant: SwiggyRestaurant = {
        id: restaurantId,
        name: restaurantName,
        rating: Number(matchedRestaurant.rating ?? matchedRestaurant.avgRating ?? 4.5),
        distanceKm: Number(matchedRestaurant.distanceKm ?? matchedRestaurant.distance ?? 0.5),
        deliveryTime: Number(
          matchedRestaurant.deliveryTime ??
            matchedRestaurant.deliveryTimeMinutes ??
            matchedRestaurant.sla ??
            25
        ),
        availabilityStatus: String(matchedRestaurant.availabilityStatus || 'OPEN').toUpperCase(),
        cuisines: Array.isArray(matchedRestaurant.cuisines)
          ? matchedRestaurant.cuisines
          : ['Biryani', 'Indian']
      };

      // Step 3: Search menu in selected restaurant
      const menuSearchQuery = cleanDish || 'biryani';
      let menuItems: SwiggyMenuItem[] = [];

      try {
        const menuResult = await (client as any).callTool('search_menu', {
          addressId: String(addressId),
          query: menuSearchQuery,
          restaurantIdOfAddedItem: restaurantId,
          vegFilter,
          offset: 0
        });

        const menuPayload = readToolPayload(menuResult);
        const rawItems = findMenuItems(menuPayload);

        menuItems = rawItems.map(item => {
          const itemId = String(
            item.itemId || item.menuItemId || item.menu_item_id || item.id || ''
          );
          const name = String(item.name || item.itemName || item.dishName || 'Food Item');
          const price = Number(item.price ?? item.defaultPrice ?? 200);
          const rating = item.rating ?? '4.5';
          const totalRatings = item.totalRatings ?? '100+';

          const available =
            item.inStock === 1 ||
            item.inStock === true ||
            item.isAvailable === true ||
            item.available === true ||
            item.inStock === undefined;

          const vegetarian = item.isVeg === 1 || item.isVeg === true;

          return {
            itemId,
            name,
            price,
            rating,
            totalRatings,
            available,
            vegetarian,
            hasAddons: Boolean(item.hasAddons),
            hasVariants: Boolean(item.hasVariants || item.variations || item.variantsV2)
          };
        });
      } catch (menuError) {
        logger.error('Swiggy MCP search_menu tool call failed:', menuError);
      }

      return {
        success: true,
        source: 'swiggy',
        requestedRestaurant: preferredRestaurant,
        restaurant: formattedRestaurant,
        items: menuItems
      };
    } catch (error) {
      logger.error('SwiggyMealService error:', error);
      return {
        success: false,
        source: 'swiggy',
        requestedRestaurant: preferredRestaurant,
        items: [],
        error: error instanceof Error ? error.message : 'Swiggy MCP search failed.'
      };
    }
  }

  async close(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
    }
  }
}
