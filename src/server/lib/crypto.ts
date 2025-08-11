import { SimpleCrypto } from "simple-crypto-js";
import { env } from "~/env";

export const crypto = new SimpleCrypto(env.ENCRYPTION_KEY);
