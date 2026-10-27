import type { Scope } from "@repo/core";
import type { Context } from "../trpc/context";

export interface IHandlerPropsWithoutAuth<T> {
  input: T;
  ctx: Context;
}

/** `scope` is set when the procedure declared `meta.permission`. */
export interface IHandlerPropsWithAuth<T> {
  input: T;
  ctx: Context & { auth: NonNullable<Context["auth"]>; scope: Scope | null };
}
