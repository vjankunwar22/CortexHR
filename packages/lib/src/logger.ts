import pino from "pino";

export type Logger = pino.Logger;

export function createLogger(name: string, level = process.env.LOG_LEVEL ?? "info"): Logger {
  const dev = process.env.NODE_ENV !== "production";
  return pino({
    name,
    level,
    ...(dev && { transport: { target: "pino-pretty", options: { colorize: true } } }),
  });
}
