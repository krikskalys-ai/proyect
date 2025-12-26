import "dotenv/config";
import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import cookieParser from "cookie-parser";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./server/_core/oauth.js";
import { appRouter } from "./server/routers.js";
import { createContext } from "./server/_core/context.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = createServer(app);

// Middleware
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cookieParser());

// OAuth routes
registerOAuthRoutes(app);

// tRPC API
app.use(
  "/api/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext,
  })
);

// Serve static files (React build)
const distPath = path.join(__dirname, "dist", "public");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  
  // SPA fallback
  app.get("*", (req, res) => {
    const indexPath = path.join(distPath, "index.html");
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).send("App not built. Run: npm run build");
    }
  });
} else {
  app.get("*", (req, res) => {
    res.status(503).send("App not built. Run: npm run build");
  });
}

// Start server
const port = parseInt(process.env.PORT || "3000");
server.listen(port, () => {
  console.log(`\n✓ Server running on http://localhost:${port}/\n`);
  console.log("  Phishing page: http://localhost:3000/");
  console.log("  Admin panel:  http://localhost:3000/admin\n");
});
