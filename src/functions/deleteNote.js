const { app } = require("@azure/functions");
const { CosmosClient } = require("@azure/cosmos");

const client = new CosmosClient({
  endpoint: process.env.COSMOS_ENDPOINT,
  key: process.env.COSMOS_KEY
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

app.http("deleteNote", {
  methods: ["DELETE", "OPTIONS"],
  authLevel: "anonymous",

  handler: async (req) => {
    if (req.method === "OPTIONS") {
      return { status: 204, headers: corsHeaders };
    }

    try {
      const id = req.query.get("id");

      if (!id) {
        return {
          status: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Missing note id" })
        };
      }

      const container = client
        .database(process.env.COSMOS_DB)
        .container(process.env.COSMOS_CONTAINER);

      // partitionKey = id (because you used /id)
      await container.item(id, id).delete();

      return {
        status: 200,
        headers: corsHeaders,
        body: JSON.stringify({ success: true })
      };

    } catch (err) {
      console.error("DELETE ERROR:", err);
      return {
        status: 500,
        headers: corsHeaders,
        body: JSON.stringify({ error: "Delete failed" })
      };
    }
  }
});