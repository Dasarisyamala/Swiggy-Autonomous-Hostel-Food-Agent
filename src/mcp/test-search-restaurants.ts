import { MCPClient } from './client';

function readToolPayload(result: any): any {
  if (result?.structuredContent) {
    return result.structuredContent;
  }

  const textItem = result?.content?.find(
    (item: any) =>
      item?.type === 'text' &&
      typeof item?.text === 'string'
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
        (
          'addressId' in item ||
          'address_id' in item ||
          (
            'id' in item &&
            (
              'addressLine' in item ||
              'addressTag' in item ||
              'addressCategory' in item
            )
          )
        )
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
    'cuisines' in item;

  return (
    hasRestaurantId &&
    hasRestaurantInformation
  );
}

function findRestaurantList(value: any): any[] {
  if (!value || typeof value !== 'object') {
    return [];
  }

  if (Array.isArray(value)) {
    const restaurants =
      value.filter(isRestaurant);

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

async function testRestaurantSearch(): Promise<void> {
  const client = new MCPClient();

  try {
    console.log(
      'Getting saved Swiggy addresses...'
    );

    const addressResult =
      await client.getAddresses();

    const addressPayload =
      readToolPayload(addressResult);

    const addresses =
      findAddressList(addressPayload);

    if (addresses.length === 0) {
      console.log(
        'No saved Swiggy addresses were detected.'
      );

      console.dir(addressPayload, {
        depth: 6,
        colors: true
      });

      return;
    }

    const selectedAddress =
      addresses.find(
        address =>
          String(
            address.addressTag ||
            address.addressCategory ||
            ''
          ).toLowerCase() === 'home'
      ) || addresses[0];

    const addressId =
      selectedAddress.addressId ||
      selectedAddress.address_id ||
      selectedAddress.id;

    if (!addressId) {
      throw new Error(
        'The selected address does not contain an address ID.'
      );
    }

    const addressName =
      selectedAddress.addressTag ||
      selectedAddress.addressCategory ||
      selectedAddress.name ||
      'Saved address';

    console.log(
      `Using address: ${addressName}`
    );

    const restaurantQuery =
      'Silver Dum Biryani restaurant';

    console.log(
      `Searching Swiggy for ${restaurantQuery}...`
    );

    const searchResult =
      await client.searchRestaurants(
        String(addressId),
        restaurantQuery
      );

    const searchPayload =
      readToolPayload(searchResult);

    const restaurants =
      findRestaurantList(searchPayload);

    if (restaurants.length === 0) {
      console.log(
        'No actual restaurant list was detected.'
      );

      console.log(
        'Swiggy may have returned matching food items instead of a restaurant.'
      );

      console.log(
        'Raw search result:'
      );

      console.dir(searchPayload, {
        depth: 8,
        colors: true
      });

      return;
    }

    const openRestaurants =
      restaurants.filter(
        restaurant =>
          String(
            restaurant.availabilityStatus ||
            ''
          ).toUpperCase() === 'OPEN'
      );

    console.log(
      `Found ${restaurants.length} actual restaurant(s).`
    );

    console.log(
      `${openRestaurants.length} are currently OPEN.`
    );

    if (openRestaurants.length === 0) {
      console.log(
        'No restaurant with OPEN status was found.'
      );

      console.table(
        restaurants
          .slice(0, 10)
          .map(
            restaurant => ({
              name:
                restaurant.name ||
                restaurant.restaurantName ||
                '-',

              restaurantId:
                restaurant.restaurantId ||
                restaurant.restaurant_id ||
                restaurant.id ||
                '-',

              rating:
                restaurant.rating ??
                restaurant.avgRating ??
                '-',

              distanceKm:
                restaurant.distanceKm ??
                restaurant.distance ??
                '-',

              deliveryTime:
                restaurant.deliveryTime ??
                restaurant.deliveryTimeMinutes ??
                restaurant.sla ??
                '-',

              status:
                restaurant.availabilityStatus ||
                'UNKNOWN'
            })
          )
      );

      return;
    }

    console.table(
      openRestaurants
        .slice(0, 10)
        .map(
          restaurant => ({
            name:
              restaurant.name ||
              restaurant.restaurantName ||
              '-',

            restaurantId:
              restaurant.restaurantId ||
              restaurant.restaurant_id ||
              restaurant.id ||
              '-',

            rating:
              restaurant.rating ??
              restaurant.avgRating ??
              '-',

            distanceKm:
              restaurant.distanceKm ??
              restaurant.distance ??
              '-',

            deliveryTime:
              restaurant.deliveryTime ??
              restaurant.deliveryTimeMinutes ??
              restaurant.sla ??
              '-',

            status:
              restaurant.availabilityStatus
          })
        )
    );
  } catch (error) {
    console.error(
      'Restaurant search failed:'
    );

    console.error(error);
  } finally {
    try {
      await client.close();
    } catch {
      // Ignore errors that occur only while closing MCP.
    }
  }
}

testRestaurantSearch();