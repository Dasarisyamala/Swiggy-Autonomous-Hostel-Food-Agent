import { MCPClient } from './client';

async function testTools(): Promise<void> {
  const client = new MCPClient();

  try {
    console.log(
      'Connecting to Swiggy Food MCP...'
    );

    const result =
      await client.listTools();

    console.log(
      `Found ${result.tools.length} tools`
    );

    for (const tool of result.tools) {
      console.log(
        `\nTool: ${tool.name}`
      );

      console.log(
        tool.description || 'No description'
      );

      console.dir(
        tool.inputSchema,
        {
          depth: 10,
          colors: true
        }
      );
    }
  } catch (error) {
    console.error(
      'Unable to list Swiggy tools:',
      error
    );
  } finally {
    try {
      await client.close();
    } catch {
      // Ignore shutdown-only transport errors.
    }
  }
}

testTools();