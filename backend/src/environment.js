import "dotenv/config";
import { setServers } from "node:dns";

const servers = process.env.MONGODB_DNS_SERVERS?.split(",")
  .map(server => server.trim())
  .filter(Boolean);

if (process.env.NODE_ENV !== "production" && servers?.length && process.env.MONGODB_URI?.startsWith("mongodb+srv://")) {
  setServers(servers);
}
