export type VoucherScope = 'GLOBAL' | 'EVENT' | 'TICKET_TYPE';
export type VoucherDiscountType = 'PERCENTAGE' | 'FIXED';

export interface ValidateVoucherItem {
  ticketTypeId: string;
  pricingPhaseId: string;
  quantity: number;
}

export interface ValidateVouchersPayload {
  items: ValidateVoucherItem[];
  voucherCodes: string[];
}

export interface AppliedVoucher {
  id: string;
  code: string;
  scope: VoucherScope;
  discountType: VoucherDiscountType;
  discountAmount: string | number;
}

export interface ValidateVouchersResponse {
  subtotalAmount: string | number;
  discountAmount: string | number;
  platformFeeAmount: string | number;
  totalAmount: string | number;
  appliedVouchers: AppliedVoucher[];
}
