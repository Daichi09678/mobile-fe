import {
  CheckCircle2,
  Clock,
  CreditCard,
  ShieldCheck,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBadge, type BadgeTone } from '@/components/ui/StatusBadge';
import { PAYMENT_METHOD_OPTIONS } from '@/constants/catalog';
import { Fonts, Palette, Radii } from '@/constants/theme';
import type { BackendOrderStatus } from '@/types/order.types';
import { formatCountdown, formatDateTime } from '@/utils/format';

export function getOrderStatusMeta(status: BackendOrderStatus): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case 'PAID':
      return { label: 'Lunas', tone: 'available' };
    case 'PENDING':
      return { label: 'Menunggu Bayar', tone: 'vip' };
    case 'EXPIRED':
      return { label: 'Kedaluwarsa', tone: 'low' };
    case 'CANCELLED':
      return { label: 'Dibatalkan', tone: 'danger' };
    case 'REFUNDED':
      return { label: 'Refund', tone: 'neutral' };
    default:
      return { label: status, tone: 'neutral' };
  }
}

export function OrderStatusBadge({ status }: { status: BackendOrderStatus }) {
  const meta = getOrderStatusMeta(status);
  return <StatusBadge label={meta.label} tone={meta.tone} />;
}

export function CountdownTimer({
  expiresAt,
  onExpire,
  light = false,
}: {
  expiresAt: string;
  onExpire?: () => void;
  light?: boolean;
}) {
  const [now, setNow] = useState(() => Date.now());
  const { expired, label } = formatCountdown(expiresAt, now);

  useEffect(() => {
    if (expired) {
      onExpire?.();
      return;
    }
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [expired, onExpire]);

  return (
    <View style={[styles.timerPill, light && styles.timerPillLight]}>
      <Clock size={13} color={light ? Palette.gold : Palette.terracotta} />
      <Text style={[styles.timerText, light && styles.timerTextLight]}>
        {expired ? 'Waktu habis' : `Sisa waktu ${label}`}
      </Text>
    </View>
  );
}

/**
 * Mirrors Web OrderProgressStepper.tsx (dark espresso 3-step gold-accented progress).
 */
export function OrderProgressStepper({
  createdAt,
  status,
  ticketsCount,
}: {
  createdAt: string;
  status: BackendOrderStatus;
  ticketsCount: number;
}) {
  const statusLabel = getOrderStatusMeta(status).label;
  return (
    <View style={styles.stepperWrap}>
      <View style={styles.stepItem}>
        <CheckCircle2 size={16} color={Palette.gold} />
        <Text style={styles.stepText}>
          Pesanan Dibuat · {formatDateTime(createdAt)}
        </Text>
      </View>

      <View
        style={[
          styles.stepItem,
          status === 'PENDING' && styles.stepItemHighlight,
          status !== 'PAID' && status !== 'PENDING' && styles.stepItemMuted,
        ]}
      >
        <Clock size={16} color={Palette.gold} />
        <Text
          style={[
            styles.stepText,
            status !== 'PAID' && status !== 'PENDING' && styles.stepTextMuted,
          ]}
        >
          {status === 'PAID'
            ? 'Pembayaran Terverifikasi'
            : status === 'PENDING'
              ? 'Menunggu Konfirmasi Bayar'
              : statusLabel}
        </Text>
      </View>

      <View
        style={[
          styles.stepItem,
          status === 'PAID' && styles.stepItemHighlight,
          status !== 'PAID' && styles.stepItemMuted,
        ]}
      >
        <ShieldCheck size={16} color={Palette.gold} />
        <Text style={[styles.stepText, status !== 'PAID' && styles.stepTextMuted]}>
          {ticketsCount > 0
            ? `${ticketsCount} E-Ticket QR Terbit`
            : 'E-Ticket Terbit Setelah Lunas'}
        </Text>
      </View>
    </View>
  );
}

export function PaymentMethodSelector({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (methodId: string) => void;
}) {
  return (
    <View style={styles.methodList}>
      {PAYMENT_METHOD_OPTIONS.map((opt) => {
        const active = selected === opt.id;
        return (
          <Pressable
            key={opt.id}
            onPress={() => onSelect(opt.id)}
            style={[styles.methodCard, active && styles.methodCardActive]}
          >
            <View style={[styles.radioOuter, active && styles.radioOuterActive]}>
              {active ? <View style={styles.radioInner} /> : null}
            </View>
            <View style={styles.methodInfo}>
              <View style={styles.methodTopRow}>
                <Text style={styles.methodLabel}>{opt.label}</Text>
                {opt.badge ? (
                  <StatusBadge label={opt.badge} tone="vip" />
                ) : null}
              </View>
              <Text style={styles.methodDesc}>{opt.desc}</Text>
            </View>
            <CreditCard
              size={18}
              color={active ? Palette.caramel : Palette.latte}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: Palette.lowBg,
  },
  timerPillLight: {
    backgroundColor: 'rgba(212, 169, 119, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(212, 169, 119, 0.45)',
  },
  timerText: {
    fontFamily: Fonts?.mono,
    fontSize: 11.5,
    fontWeight: '700',
    color: Palette.terracotta,
  },
  timerTextLight: {
    color: Palette.gold,
  },
  stepperWrap: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(250, 246, 240, 0.16)',
    gap: 8,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: 'rgba(250, 246, 240, 0.1)',
  },
  stepItemHighlight: {
    backgroundColor: 'rgba(212, 169, 119, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(212, 169, 119, 0.48)',
  },
  stepItemMuted: {
    backgroundColor: 'rgba(250, 246, 240, 0.06)',
  },
  stepText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.bgPrimary,
  },
  stepTextMuted: {
    color: 'rgba(250, 246, 240, 0.6)',
  },
  methodList: { gap: 10 },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: Radii.md,
    backgroundColor: Palette.bgPrimary,
    borderWidth: 1.5,
    borderColor: Palette.bgMuted,
  },
  methodCardActive: {
    borderColor: Palette.caramel,
    backgroundColor: '#FFFBF4',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Palette.latte,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: Palette.espresso,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Palette.espresso,
  },
  methodInfo: { flex: 1, gap: 2 },
  methodTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  methodLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.espresso,
  },
  methodDesc: {
    fontSize: 12,
    color: Palette.mocha,
  },
});
