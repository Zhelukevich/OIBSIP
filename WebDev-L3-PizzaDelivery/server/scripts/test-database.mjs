import { randomBytes } from "node:crypto";

export function newE2eDatabaseName() {
  return `pizza_e2e_${randomBytes(12).toString("hex")}`;
}

export function isolatedTestUri(source, database) {
  if (!/^pizza_e2e_[a-f0-9]{24}$/.test(database ?? "")) {
    throw new Error("Invalid isolated E2E database name.");
  }
  // Preserve authentication, replica-set hosts and query options; replace only the database.
  const parsed = /^(mongodb(?:\+srv)?:\/\/[^/?#]+)(?:\/[^?#]*)?(\?[^#]*)?$/.exec(
    source?.trim() ?? "",
  );
  if (!parsed) throw new Error("Set TEST_MONGODB_URI to a MongoDB test replica set URI.");
  const options = new URLSearchParams(parsed[2]?.slice(1));
  if (
    parsed[1].includes("@") &&
    ![...options.keys()].some((key) => key.toLowerCase() === "authsource" && options.get(key))
  ) {
    throw new Error(
      "Credentials in TEST_MONGODB_URI require an explicit authSource before isolating E2E.",
    );
  }
  return `${parsed[1]}/${database}${parsed[2] ?? ""}`;
}
