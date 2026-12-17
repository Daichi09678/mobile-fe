import { apiClient } from '@/services/api-client';
import type {
  ValidateVouchersPayload,
  ValidateVouchersResponse,
} from '@/types/voucher.types';

export const voucherService = {
  async validateVouchers(payload: ValidateVouchersPayload) {
    return apiClient<ValidateVouchersResponse>('/vouchers/validate', {
      method: 'POST',
      authenticated: true,
      body: JSON.stringify(payload),
    });
  },
};
