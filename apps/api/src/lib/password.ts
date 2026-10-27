import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb);

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${((await scrypt(password, salt, 64)) as Buffer).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const expected = Buffer.from(hash ?? "", "hex");
  const actual = (await scrypt(password, Buffer.from(salt ?? "", "hex"), 64)) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
