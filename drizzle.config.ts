import { defineConfig } from "drizzle-kit";

export default defineConfig({
    schema: [
        "./src/backend/db/schema.ts",
        "./src/backend/features/analytics/schema.ts",
        "./src/backend/features/version-manager/schema.ts",
        "./src/backend/features/featurescripts/schema.ts",
        "./src/backend/features/environments/schema.ts",
        "./src/backend/features/aster/schema.ts",
        "./src/backend/features/cache-versions/schema.ts",
        "./src/backend/features/agents/schema.ts",
        "./src/backend/features/accounts/schema.ts",
        "./src/backend/features/feedback/schema.ts",
        "./src/backend/features/server-logs/schema.ts",
        "./src/backend/features/performance/schema.ts"
    ],
    out: "./drizzle",
    dialect: "sqlite",
    driver: "d1-http",
    dbCredentials: {
        accountId: process.env.CLOUDFLARE_ACCOUNT_ID!,
        // Database id shouldn't actually be used for anything except explicit drizzle commands, but set anyways
        databaseId: "659e919411f847529a0b0b8cb72ee61b",
        token: process.env.CLOUDFLARE_D1_TOKEN!
    }
});
