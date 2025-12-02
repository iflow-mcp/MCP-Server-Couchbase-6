import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { connect, Cluster } from 'couchbase';
import { registerTools } from './registry';
require('dotenv').config();

// Load environment variables

async function main() {
  const COUCHBASE_URL = process.env.COUCHBASE_URL;
  const BUCKET = process.env.COUCHBASE_BUCKET;
  const USERNAME = process.env.COUCHBASE_USERNAME;
  const PASSWORD = process.env.COUCHBASE_PASSWORD;

  // console.log(JSON.stringify(process.env, null, 2))

  if (!COUCHBASE_URL || !BUCKET || !USERNAME || !PASSWORD) {
    console.error("Error: Missing Couchbase connection environment variables.");
    console.error("Please set COUCHBASE_URL, COUCHBASE_BUCKET, COUCHBASE_USERNAME, and COUCHBASE_PASSWORD.");
    process.exit(1);
  }

  let cluster: Cluster;
  let defaultBucket: any;

  try {
    // Connect to Couchbase with timeout
    cluster = await Promise.race([
      connect(COUCHBASE_URL, {
        username: USERNAME,
        password: PASSWORD,
      }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout')), 5000)
      )
    ]) as Cluster;

    // Get the default bucket
    defaultBucket = cluster.bucket(BUCKET);
  } catch (error) {
    console.error("Warning: Could not connect to Couchbase:", error);
    // Continue without Couchbase connection for testing purposes
    cluster = null as any;
    defaultBucket = null;
  }

  // Create MCP server instance
  const server = new McpServer({
    name: 'couchbase-mcp-server',
    version: '1.0.0',
  });

  // Register all tools
  registerTools(server, cluster, defaultBucket);

  // Start the server
  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.log('Couchbase MCP Server is running...');
}

main().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

export { registerQueryTools } from './tools/query'; 