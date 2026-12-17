import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { MAX_TICKETS_PER_ORDER } from '@/constants/catalog';
import type {
  BackendEventDetail,
  BackendPricingPhase,
  BackendSeatingType,
  BackendSeat,
  BackendTicketType,
} from '@/types/event.types';
import { parseDecimal } from '@/types/event.types';

export interface SelectedCartItem {
  ticketTypeId: string;
  ticketTypeName: string;
  seatingType: BackendSeatingType;
  pricingPhaseId: string;
  pricingPhaseName: string;
  unitPrice: number;
  quantity: number;
  seatIds: string[];
  seatLabels: string[];
}

interface CheckoutStoreState {
  event: BackendEventDetail | null;
  items: SelectedCartItem[];
  paymentMethod: string;
  voucherCode: string;
  idempotencyKey: string;
  setEvent: (event: BackendEventDetail) => void;
  setAreaQuantity: (
    ticketType: BackendTicketType,
    phase: BackendPricingPhase,
    nextQty: number,
  ) => void;
  setSeatedSelection: (
    ticketType: BackendTicketType,
    phase: BackendPricingPhase,
    seats: BackendSeat[],
  ) => void;
  setPaymentMethod: (method: string) => void;
  setVoucherCode: (code: string) => void;
  regenerateIdempotencyKey: () => string;
  totalQuantity: () => number;
  subtotal: () => number;
  clearCart: () => void;
}

function makeKey(): string {
  try {
    return Crypto.randomUUID();
  } catch {
    return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

export const useCheckoutStore = create<CheckoutStoreState>((set, get) => ({
  event: null,
  items: [],
  paymentMethod: 'QRIS',
  voucherCode: '',
  idempotencyKey: makeKey(),

  setEvent: (event) => {
    const current = get().event;
    if (current && current.id !== event.id) {
      set({
        event,
        items: [],
        voucherCode: '',
        idempotencyKey: makeKey(),
      });
    } else {
      set({ event });
    }
  },

  setAreaQuantity: (ticketType, phase, nextQty) => {
    const items = get().items;
    const otherQty = items
      .filter((i) => i.ticketTypeId !== ticketType.id)
      .reduce((sum, i) => sum + i.quantity, 0);
    const maxAllowed = Math.max(
      0,
      Math.min(MAX_TICKETS_PER_ORDER - otherQty, ticketType.availableCount),
    );
    const clamped = Math.max(0, Math.min(nextQty, maxAllowed));

    const filtered = items.filter((i) => i.ticketTypeId !== ticketType.id);
    if (clamped > 0) {
      filtered.push({
        ticketTypeId: ticketType.id,
        ticketTypeName: ticketType.name,
        seatingType: ticketType.seatingType,
        pricingPhaseId: phase.id,
        pricingPhaseName: phase.name,
        unitPrice: parseDecimal(phase.price),
        quantity: clamped,
        seatIds: [],
        seatLabels: [],
      });
    }
    set({ items: filtered, idempotencyKey: makeKey() });
  },

  setSeatedSelection: (ticketType, phase, seats) => {
    const items = get().items;
    const otherQty = items
      .filter((i) => i.ticketTypeId !== ticketType.id)
      .reduce((sum, i) => sum + i.quantity, 0);
    const maxAllowed = Math.max(0, MAX_TICKETS_PER_ORDER - otherQty);
    const sliced = seats.slice(0, maxAllowed);

    const filtered = items.filter((i) => i.ticketTypeId !== ticketType.id);
    if (sliced.length > 0) {
      filtered.push({
        ticketTypeId: ticketType.id,
        ticketTypeName: ticketType.name,
        seatingType: 'SEATED',
        pricingPhaseId: phase.id,
        pricingPhaseName: phase.name,
        unitPrice: parseDecimal(phase.price),
        quantity: sliced.length,
        seatIds: sliced.map((s) => s.id),
        seatLabels: sliced.map((s) => s.label),
      });
    }
    set({ items: filtered, idempotencyKey: makeKey() });
  },

  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),

  setVoucherCode: (voucherCode) =>
    set({ voucherCode: voucherCode.trim().toUpperCase(), idempotencyKey: makeKey() }),

  regenerateIdempotencyKey: () => {
    const next = makeKey();
    set({ idempotencyKey: next });
    return next;
  },

  totalQuantity: () => get().items.reduce((sum, item) => sum + item.quantity, 0),

  subtotal: () =>
    get().items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),

  clearCart: () =>
    set({
      event: null,
      items: [],
      voucherCode: '',
      paymentMethod: 'QRIS',
      idempotencyKey: makeKey(),
    }),
}));
