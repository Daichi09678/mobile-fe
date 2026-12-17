import type { BackendSeat } from '@/types/event.types';

export type BackendOrderStatus =
  | 'PENDING'
  | 'PAID'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUNDED';

export type BackendPaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';
export type BackendTicketStatus = 'ISSUED' | 'USED' | 'REVOKED';

export interface CheckoutItemRequest {
  ticketTypeId: string;
  pricingPhaseId: string;
  quantity: number;
  rowLabel?: string;
}

export interface CheckoutRequest {
  items: CheckoutItemRequest[];
  voucherCodes?: string[];
  paymentMethod: string;
}

export interface OrderSummaryResponse {
  id: string;
  orderCode: string;
  eventId: string;
  buyerEmail?: string;
  status: BackendOrderStatus;
  subtotalAmount: string | number;
  discountAmount: string | number;
  platformFeeAmount: string | number;
  totalAmount: string | number;
  expiresAt: string;
  createdAt: string;
}

export interface OrderItemResponse {
  id: string;
  ticketTypeId: string;
  ticketTypeName: string;
  pricingPhaseId: string;
  pricingPhaseName: string;
  quantity: number;
  unitPrice: string | number;
  subtotal: string | number;
}

export interface PaymentResponse {
  id: string;
  provider: string;
  providerTxId?: string | null;
  paymentMethod: string;
  paymentUrl?: string | null;
  snapToken?: string | null;
  amount: string | number;
  status: BackendPaymentStatus;
  paidAt?: string | null;
  expiredAt: string;
}

export interface TicketResponse {
  id: string;
  orderItemId: string;
  ticketTypeId: string;
  seatId?: string | null;
  seatLabel?: string | null;
  ticketCode: string;
  qrToken: string;
  status: BackendTicketStatus;
  checkedInAt?: string | null;
}

export interface OrderDetailResponse {
  id: string;
  userId: string;
  eventId: string;
  orderCode: string;
  buyerEmail: string;
  status: BackendOrderStatus;
  subtotalAmount: string | number;
  discountAmount: string | number;
  platformFeeAmount: string | number;
  totalAmount: string | number;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemResponse[];
  assignedSeats?: BackendSeat[];
  payment?: PaymentResponse | null;
  tickets?: TicketResponse[];
}

export interface CachedTicketEntry {
  ticket: TicketResponse;
  orderId: string;
  orderCode: string;
  paymentMethod?: string;
  buyerEmail: string;
  eventId: string;
  eventName: string;
  eventDate: string;
  eventEndDate?: string;
  eventVenue: string;
  eventCity: string;
  eventBannerUrl?: string | null;
  ticketTypeName: string;
  unitPrice?: string | number;
  seatLabel?: string | null;
}
