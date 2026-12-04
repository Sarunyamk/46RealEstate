import type { AccountLinkPurpose } from "./account-link-tokens.interface.js";

export const ACCOUNT_LINK_DELIVERY = Symbol("ACCOUNT_LINK_DELIVERY");

export interface AccountLinkDeliveryRequest {
  purpose: AccountLinkPurpose;
  email: string;
  token: string;
  expiresAt: Date;
}

export interface AccountLinkDelivery {
  capture(input: AccountLinkDeliveryRequest): void;
}
