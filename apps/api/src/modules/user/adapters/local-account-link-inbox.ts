import type {
  AccountLinkDelivery,
  AccountLinkDeliveryRequest,
} from "../interfaces/account-link-delivery.interface.js";
import type { AccountLinkPurpose } from "../interfaces/account-link-tokens.interface.js";

interface AccountLinkEmail {
  url: string;
  expiresAt: Date;
}

export class LocalAccountLinkInbox implements AccountLinkDelivery {
  private readonly messages = new Map<string, AccountLinkEmail>();

  capture({ email, purpose, token, expiresAt }: AccountLinkDeliveryRequest) {
    const route = purpose === "INVITATION" ? "accept-invitation" : "reset-password";
    const link = new URL(`/th/back-office/${route}`, "http://localhost:3000");
    link.hash = new URLSearchParams({ token }).toString();
    this.messages.set(`${purpose}:${email}`, { url: link.toString(), expiresAt });
  }

  take(email: string, purpose: AccountLinkPurpose) {
    const key = `${purpose}:${email}`;
    const message = this.messages.get(key);
    this.messages.delete(key);
    return message;
  }
}
