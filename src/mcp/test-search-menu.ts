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

function getAvailability(item: any): string {
  if (
    item.inStock === 1 ||
    item.inStock === true ||
    item.isAvailable === true ||
    item.available === true
  ) {
    return 'Yes';
  }

  if (
    item.inStock === 0 ||
    item.inStock === false ||
    item.isAvailable === false ||
    item.available === false
  ) {
    return 'No';
  }

  return 'Unknown';
}

async function testMenuSearch(): Promise<void> {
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
        'No saved Swiggy address was detected.'
      );

      console.dir(addressPayload, {
        depth: 8,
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
        'The selected address has no address ID.'
      );
    }

    const restaurantId = '68615';
    const dishQuery = 'biryani';

    console.log(
      'Restaurant: Silver Dum Biryani - Original'
    );

    console.log(
      `Searching menu for ${dishQuery}...`
    );

    const menuResult =
      await (client as any).callTool(
        'search_menu',
        {
          addressId: String(addressId),
          query: dishQuery,
          restaurantIdOfAddedItem:
            restaurantId,
          vegFilter: 0,
          offset: 0
        }
      );

    const menuPayload =
      readToolPayload(menuResult);

    const menuItems =
      findMenuItems(menuPayload);

    if (menuItems.length === 0) {
      console.log(
        'Menu search completed, but menu items could not be formatted.'
      );

      console.log('Raw result:');

      console.dir(menuPayload, {
        depth: 10,
        colors: true
      });

      return;
    }

    console.log(
      `Found ${menuItems.length} menu item(s).`
    );

    console.table(
      menuItems
        .slice(0, 15)
        .map(
          item => ({
            name:
              item.name ||
              item.itemName ||
              item.dishName ||
              '-',

            itemId:
              item.itemId ||
              item.menuItemId ||
              item.menu_item_id ||
              item.id ||
              '-',

            price:
              item.price ??
              item.defaultPrice ??
              '-',

            rating:
              item.rating ??
              '-',

            totalRatings:
              item.totalRatings ??
              '-',

            veg:
              item.isVeg === true ||
              item.isVeg === 1
                ? 'Yes'
                : 'No',

            addons:
              item.hasAddons === true
                ? 'Available'
                : 'No',

            variants:
              item.hasVariants === true ||
              Array.isArray(item.variations) ||
              item.variantsV2
                ? 'Available'
                : 'No',

            available:
              getAvailability(item)
          })
        )
    );
  } catch (error) {
    console.error(
      'Menu search failed:'
    );

    console.error(error);
  } finally {
    try {
      await client.close();
    } catch {
      // Ignore MCP shutdown-only errors.
    }
  }
}

testMenuSearch();