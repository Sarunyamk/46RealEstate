import type {
  InvitationDelivery,
  InvitationDeliveryRequest,
} from "../interfaces/invitation-delivery.interface.js";

interface InvitationEmail {
  url: string;
  expiresAt: Date;
}

export class LocalInvitationInbox implements InvitationDelivery {
  private readonly messages = new Map<string, InvitationEmail>();

  capture({ email, token, expiresAt }: InvitationDeliveryRequest) {
    const link = new URL("/th/back-office/accept-invitation", "http://localhost:3000");
    link.hash = new URLSearchParams({ token }).toString();
    this.messages.set(email, { url: link.toString(), expiresAt });
  }

  take(email: string) {
    const message = this.messages.get(email);
    this.messages.delete(email);
    return message;
  }
}
