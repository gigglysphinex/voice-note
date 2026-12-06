const { app } = require("@azure/functions");
const { CosmosClient } = require("@azure/cosmos");

const client = new CosmosClient({
  endpoint: process.env.COSMOS_ENDPOINT,
  key: process.env.COSMOS_KEY
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

app.http("listNotes", {
  methods: ["GET", "OPTIONS"],
  authLevel: "anonymous",

  handler: async (req) => {
    if (req.method === "OPTIONS") {
      return { status: 204, headers: corsHeaders };
    }

    try {
      const database = client.database(process.env.COSMOS_DB);
      const container = database.container(process.env.COSMOS_CONTAINER);

      const query = {
        query: "SELECT * FROM c ORDER BY c.createdAt DESC"
      };

      const { resources } = await container.items
        .query(query)
        .fetchAll();

      return {
        status: 200,
        headers: corsHeaders,
        body: JSON.stringify(resources)
      };

    } catch (err) {
      console.error("LIST ERROR:", err);
      return {
        status: 500,
        headers: corsHeaders,
        body: JSON.stringify({ error: "Failed to fetch notes" })
      };
    }
  }
});