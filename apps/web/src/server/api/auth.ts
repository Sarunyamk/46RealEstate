import "server-only";
import { getSession, login, logout } from "@46/api-client";
import type { LoginData } from "@46/api-client";
import { getNestApiOptions } from "./config";

export function signIn(body: LoginData["body"], previousToken?: string) {
  return login({
    ...getNestApiOptions(),
    body,
    auth: previousToken,
  });
}

export function fetchSession(token: string) {
  return getSession({ ...getNestApiOptions(), auth: token });
}

export function signOut(token: string) {
  return logout({ ...getNestApiOptions(), auth: token });
}
