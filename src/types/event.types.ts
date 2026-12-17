export type BackendSeatingType = 'AREA' | 'SEATED';
export type BackendSeatStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD';
export type BackendEventStatus = 'DRAFT' | 'PUBLISHED' | 'COMPLETED' | 'CANCELLED';

export interface BackendEventListItem {
  id: string;
  organizerId: string;
  organizerName?: string | null;
  name: string;
  bannerUrl?: string | null;
  category: string;
  city: string;
  location: string;
  startTime: string;
  endTime: string;
  status: string;
  isSalesOpen?: boolean;
  inventoryMode: string;
  lowestPrice?: string | number | null;
  totalAvailable?: number | null;
  soldOut?: boolean | null;
  createdAt: string;
}

export interface BackendEventOrganizerSummary {
  userId: string;
  profileId?: string | null;
  orgName: string;
  logoUrl?: string | null;
}

export interface BackendEventArtist {
  id: string;
  name: string;
  bio?: string | null;
  avatarUrl?: string | null;
}

export interface BackendEventTicketSummary {
  totalAvailable: number;
  lowestPrice: string | number | null;
  soldOut: boolean;
}

export interface BackendEventDetail {
  id: string;
  name: string;
  description: string;
  bannerUrl?: string | null;
  category: string;
  city: string;
  location: string;
  startTime: string;
  endTime: string;
  status: string;
  isSalesOpen?: boolean;
  inventoryMode: string;
  leadOrganizer?: BackendEventOrganizerSummary | null;
  coOrganizers: Array<{
    userId: string;
    name: string;
    orgName: string;
    logoUrl?: string | null;
    assignedAt: string;
  }>;
  artists: BackendEventArtist[];
  ticketSummary: BackendEventTicketSummary;
  createdAt: string;
  updatedAt: string;
}

export interface BackendInventory {
  id: string;
  channel: string;
  quota: number;
  sold: number;
  reserved: number;
  available: number;
}

export interface BackendPricingPhase {
  id: string;
  name: string;
  price: string | number;
  quota: number | null;
  sold: number;
  reserved: number;
  startAt: string;
  endAt: string;
  isActive: boolean;
}

export interface BackendTicketType {
  id: string;
  eventId: string;
  name: string;
  description?: string | null;
  seatingType: BackendSeatingType;
  availableCount: number;
  inventories?: BackendInventory[];
  pricingPhases: BackendPricingPhase[];
  createdAt: string;
  updatedAt: string;
}

export interface BackendSeat {
  id: string;
  rowLabel: string;
  seatNumber: number;
  label: string;
  status: BackendSeatStatus;
}

export function parseDecimal(value: string | number | null | undefined): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function pricingPhaseRemaining(phase: BackendPricingPhase): number | null {
  if (phase.quota == null) return null;
  return Math.max(0, phase.quota - phase.sold - phase.reserved);
}

export function isPricingPhaseCurrentlyActive(
  phase: BackendPricingPhase,
  nowMs = Date.now(),
): boolean {
  if (typeof phase.isActive === 'boolean') return phase.isActive;
  const start = Date.parse(phase.startAt);
  const end = Date.parse(phase.endAt);
  if (Number.isNaN(start) || Number.isNaN(end)) return true;
  return nowMs >= start && nowMs <= end;
}

export function pickActivePricingPhase(
  phases: BackendPricingPhase[] | undefined,
): BackendPricingPhase | null {
  if (!phases || phases.length === 0) return null;
  const activeWithStock = phases.find((p) => {
    if (!isPricingPhaseCurrentlyActive(p)) return false;
    const rem = pricingPhaseRemaining(p);
    return rem === null || rem > 0;
  });
  if (activeWithStock) return activeWithStock;
  const active = phases.find((p) => isPricingPhaseCurrentlyActive(p));
  return active ?? phases[0];
}
