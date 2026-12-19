import dns from "node:dns";
import mongoose from "mongoose";

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing in server/.env");
  }

  // Opt-in override for networks where Node's DNS resolver falls back to 127.0.0.1
  if (process.env.DNS_SERVERS) {
    const servers = process.env.DNS_SERVERS.split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (servers.length > 0) {
      dns.setServers(servers);
    }
  }

  const conn = await mongoose.connect(uri);
  console.log(
    `MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
  );
  return conn;
};