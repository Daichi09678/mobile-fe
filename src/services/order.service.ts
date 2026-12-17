import * as Crypto from 'expo-crypto';
import { apiClient } from '@/services/api-client';
import type {
  BackendOrderStatus,
  CheckoutRequest,
  OrderDetailResponse,
  OrderSummaryResponse,
} from '@/types/order.types';

export interface GetOrdersParams {
  page?: number;
  limit?: number;
  status?: BackendOrderStatus | '';
}

function makeFallbackKey(): string {
  try {
    return Crypto.randomUUID();
  } catch {
    return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

export const orderService = {
  async checkout(payload: CheckoutRequest, idempotencyKey?: string) {
    const key = idempotencyKey?.trim() || makeFallbackKey();
    return apiClient<OrderDetailResponse>('/orders/checkout', {
      method: 'POST',
      headers: {
        'Idempotency-Key': key,
      },
      body: JSON.stringify(payload),
    });
  },

  async getMyOrders(params?: GetOrdersParams) {
    const sp = new URLSearchParams();
    if (params?.page) sp.set('page', String(params.page));
    if (params?.limit) sp.set('limit', String(params.limit));
    if (params?.status) sp.set('status', params.status);
    const qs = sp.toString();
    return apiClient<OrderSummaryResponse[]>(
      `/orders${qs ? `?${qs}` : ''}`,
      { method: 'GET' },
    );
  },

  async getOrderDetail(orderId: string) {
    return apiClient<OrderDetailResponse>(
      `/orders/${encodeURIComponent(orderId)}`,
      { method: 'GET' },
    );
  },

  async cancelOrder(orderId: string) {
    return apiClient<OrderDetailResponse>(
      `/orders/${encodeURIComponent(orderId)}/cancel`,
      { method: 'POST' },
    );
  },

  async mockPayOrder(orderId: string) {
    return apiClient<OrderDetailResponse>(
      `/orders/${encodeURIComponent(orderId)}/mock-pay`,
      { method: 'POST' },
    );
  },

  async confirmSandboxOrder(orderId: string) {
    return apiClient<OrderDetailResponse>(
      `/orders/${encodeURIComponent(orderId)}/confirm-sandbox`,
      { method: 'POST' },
    );
  },
};
