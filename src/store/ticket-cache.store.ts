import { create } from 'zustand';
import { eventService } from '@/services/event.service';
import { orderService } from '@/services/order.service';
import type { BackendEventDetail } from '@/types/event.types';
import type { CachedTicketEntry } from '@/types/order.types';
import { STORAGE_KEYS, cacheGetJSON, cacheSetJSON } from '@/utils/storage';

interface TicketCachePayload {
  updatedAt: string;
  entries: CachedTicketEntry[];
}

interface TicketCacheState {
  entries: CachedTicketEntry[];
  loading: boolean;
  isOfflineFallback: boolean;
  lastSyncedAt: string | null;
  error: string | null;
  loadUserTickets: (userId: string) => Promise<void>;
  findTicketById: (ticketId: string) => CachedTicketEntry | undefined;
  reset: () => void;
}

export const useTicketCacheStore = create<TicketCacheState>((set, get) => ({
  entries: [],
  loading: false,
  isOfflineFallback: false,
  lastSyncedAt: null,
  error: null,

  loadUserTickets: async (userId: string) => {
    const cacheKey = `${STORAGE_KEYS.TICKET_CACHE_PREFIX}${userId}`;
    set({ loading: true, error: null });

    const cached = await cacheGetJSON<TicketCachePayload>(cacheKey);
    if (cached && cached.entries.length > 0 && get().entries.length === 0) {
      set({
        entries: cached.entries,
        lastSyncedAt: cached.updatedAt,
      });
    }

    try {
      const ordersRes = await orderService.getMyOrders({
        status: 'PAID',
        page: 1,
        limit: 30,
      });
      const paidOrders = Array.isArray(ordersRes.data) ? ordersRes.data : [];

      const details = await Promise.all(
        paidOrders.map((o) =>
          orderService
            .getOrderDetail(o.id)
            .then((r) => r.data)
            .catch(() => null),
        ),
      );

      const validDetails = details.filter(
        (d): d is NonNullable<typeof d> => Boolean(d),
      );

      const uniqueEventIds = Array.from(
        new Set(validDetails.map((d) => d.eventId)),
      );
      const eventMap = new Map<string, BackendEventDetail>();
      await Promise.all(
        uniqueEventIds.map(async (eventId) => {
          try {
            const evRes = await eventService.getEventById(eventId);
            eventMap.set(eventId, evRes.data);
          } catch {
            // Event fallback metadata handled below
          }
        }),
      );

      const flattened: CachedTicketEntry[] = [];
      for (const order of validDetails) {
        const ev = eventMap.get(order.eventId);
        const orderItemMap = new Map(order.items.map((item) => [item.id, item]));
        const seatLabelMap = new Map(
          (order.assignedSeats ?? []).map((seat) => [seat.id, seat.label]),
        );
        const tickets = order.tickets ?? [];

        for (const ticket of tickets) {
          const matchedItem = orderItemMap.get(ticket.orderItemId);
          const resolvedSeatLabel =
            ticket.seatLabel ??
            (ticket.seatId
              ? seatLabelMap.get(ticket.seatId) ?? 'Kursi Terdaftar'
              : null);
          flattened.push({
            ticket,
            orderId: order.id,
            orderCode: order.orderCode,
            paymentMethod: order.payment?.paymentMethod,
            buyerEmail: order.buyerEmail,
            eventId: order.eventId,
            eventName: ev?.name ?? `Konser (${order.orderCode})`,
            eventDate: ev?.startTime ?? order.createdAt,
            eventEndDate: ev?.endTime,
            eventVenue: ev?.location ?? 'Venue Konser',
            eventCity: ev?.city ?? '',
            eventBannerUrl: ev?.bannerUrl,
            ticketTypeName: matchedItem?.ticketTypeName ?? 'Tiket Konser',
            unitPrice: matchedItem?.unitPrice,
            seatLabel: resolvedSeatLabel,
          });
        }
      }

      const nowIso = new Date().toISOString();
      await cacheSetJSON<TicketCachePayload>(cacheKey, {
        updatedAt: nowIso,
        entries: flattened,
      });

      set({
        entries: flattened,
        loading: false,
        isOfflineFallback: false,
        lastSyncedAt: nowIso,
        error: null,
      });
    } catch (err: unknown) {
      if (cached) {
        set({
          entries: cached.entries,
          loading: false,
          isOfflineFallback: true,
          lastSyncedAt: cached.updatedAt,
          error: null,
        });
      } else {
        set({
          loading: false,
          isOfflineFallback: false,
          error:
            err instanceof Error
              ? err.message
              : 'Gagal memuat dompet E-Ticket.',
        });
      }
    }
  },

  findTicketById: (ticketId) =>
    get().entries.find((e) => e.ticket.id === ticketId),

  reset: () =>
    set({
      entries: [],
      loading: false,
      isOfflineFallback: false,
      lastSyncedAt: null,
      error: null,
    }),
}));
