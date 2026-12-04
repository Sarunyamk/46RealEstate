export const INVITATION_DELIVERY = Symbol("INVITATION_DELIVERY");

export interface InvitationDeliveryRequest {
  email: string;
  token: string;
  expiresAt: Date;
}

export interface InvitationDelivery {
  capture(input: InvitationDeliveryRequest): void;
}
