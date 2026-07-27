import { MCPClient } from './client';

async function inspectFoodTools() {
  const client = new MCPClient();
  try {
    const tools = await client.listTools();
    const targetTools = [
      'get_food_cart',
      'update_food_cart',
      'flush_food_cart',
      'fetch_food_coupons',
      'apply_food_coupon',
      'get_payment_options',
      'place_food_order',
      'check_payment_status',
      'confirm_order',
      'get_food_orders',
      'get_food_order_details',
      'track_food_order'
    ];

    for (const tool of tools.tools) {
      if (targetTools.includes(tool.name)) {
        console.log("=========================================");
        console.log("TOOL:", tool.name);
        console.log("SCHEMA:", JSON.stringify(tool.inputSchema, null, 2));
      }
    }
  } catch (err) {
    console.error("Error:", err);
  } finally {
    try {
      await client.close();
    } catch {}
  }
}

inspectFoodTools();
