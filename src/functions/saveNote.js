const { app } = require("@azure/functions");
const { CosmosClient } = require("@azure/cosmos");
const crypto = require("crypto");

const endpoint = process.env.COSMOS_ENDPOINT;
const key = process.env.COSMOS_KEY;
const databaseId = process.env.COSMOS_DB;
const containerId = process.env.COSMOS_CONTAINER;

const client = new CosmosClient({ endpoint, key });

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

app.http("saveNote", {
  methods: ["POST", "OPTIONS"],
  authLevel: "anonymous",

  handler: async (req) => {
    // --- CORS preflight ---
    if (req.method === "OPTIONS") {
      return { status: 204, headers: corsHeaders };
    }

    try {
      // --- Parse JSON safely ---
      let data;
      try {
        data = await req.json();
      } catch {
        return {
          status: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Invalid JSON body" })
        };
      }

      if (!data || typeof data.text !== "string") {
        return {
          status: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Invalid input: missing text" })
        };
      }

      // --- Auto-create DB ---
      const { database } = await client.databases.createIfNotExists({
        id: databaseId
      });

      // --- Auto-create Container ---
      const { container } = await database.containers.createIfNotExists({
        id: containerId,
        partitionKey: {
          paths: ["/id"]
        }
      });

      // --- Item ---
      const item = {
        id: crypto.randomUUID(),   // REQUIRED for Cosmos
        text: data.text,
        createdAt: new Date().toISOString()
      };

      await container.items.create(item);

      return {
        status: 200,
        headers: corsHeaders,
        body: JSON.stringify({ success: true })
      };

    } catch (err) {
      console.error("SAVE ERROR:", err);

      return {
        status: 500,
        headers: corsHeaders,
        body: JSON.stringify({
          error: "Save failed",
          details: err.message
        })
      };
    }
  }
});