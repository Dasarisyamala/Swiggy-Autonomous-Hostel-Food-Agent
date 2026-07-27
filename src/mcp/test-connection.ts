import { MCPClient } from './client';

async function testConnection(): Promise<void> {
  const mcpClient = new MCPClient();

  try {
    console.log(
      'Connecting to Swiggy Food MCP...'
    );

    const result =
      await mcpClient.getAddresses();

    console.log(
      'Swiggy MCP connection successful.'
    );

    console.dir(
      result,
      {
        depth: 10,
        colors: true
      }
    );
  } catch (error) {
    console.error(
      'Swiggy MCP connection failed:'
    );

    console.error(error);
  } finally {
    await mcpClient.close();
  }
}

testConnection();