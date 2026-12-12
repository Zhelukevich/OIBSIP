import { createRequire } from "node:module";
import { isolatedTestUri } from "./test-database.mjs";

const requireServer = createRequire(new URL("../package.json", import.meta.url));
const mongoose = requireServer("mongoose");

export default async function teardown() {
  const uri = isolatedTestUri(process.env.TEST_MONGODB_URI, process.env.PIZZA_E2E_DATABASE);
  const connection = await mongoose
    .createConnection(uri, { serverSelectionTimeoutMS: 5000 })
    .asPromise();
  try {
    await connection.dropDatabase();
  } finally {
    await connection.close();
  }
}
