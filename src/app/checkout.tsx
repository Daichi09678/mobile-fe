import { router } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ShieldCheck,
  Tag,
  Ticket,
  User,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PaymentMethodSelector } from '@/components/orders/OrderComponents';
import { AppButton } from '@/components/ui/AppButton';
import { EmptyState } from '@/components/ui/StateViews';
import { PLATFORM_FEE_PERCENT } from '@/constants/catalog';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { orderService } from '@/services/order.service';
import { voucherService } from '@/services/voucher.service';
import { useAuthStore } from '@/store/auth.store';
import { useCheckoutStore } from '@/store/checkout.store';
import { ROLE_ID } from '@/types/auth.types';
import { parseDecimal } from '@/types/event.types';
import type { ValidateVouchersResponse } from '@/types/voucher.types';
import { formatFullDate, formatIDR } from '@/utils/format';

export default function CheckoutScreen() {
  const user = useAuthStore((s) => s.user);
  const authStatus = useAuthStore((s) => s.status);

  const event = useCheckoutStore((s) => s.event);
  const items = useCheckoutStore((s) => s.items);
  const paymentMethod = useCheckoutStore((s) => s.paymentMethod);
  const voucherCode = useCheckoutStore((s) => s.voucherCode);
  const idempotencyKey = useCheckoutStore((s) => s.idempotencyKey);
  const setPaymentMethod = useCheckoutStore((s) => s.setPaymentMethod);
  const setVoucherCode = useCheckoutStore((s) => s.setVoucherCode);
  const clearCart = useCheckoutStore((s) => s.clearCart);

  const [voucherInput, setVoucherInput] = useState(voucherCode);
  const [voucherQuote, setVoucherQuote] =
    useState<ValidateVouchersResponse | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [validatingVoucher, setValidatingVoucher] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isNonCustomerRole =
    Boolean(user?.roleId) && user?.roleId !== ROLE_ID.USER;

  const estimatedSubtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [items],
  );

  const pricing = useMemo(() => {
    if (voucherQuote) {
      return {
        subtotal: parseDecimal(voucherQuote.subtotalAmount),
        discount: parseDecimal(voucherQuote.discountAmount),
        platformFee: parseDecimal(voucherQuote.platformFeeAmount),
        total: parseDecimal(voucherQuote.totalAmount),
      };
    }
    const platformFee = Math.round(
      (estimatedSubtotal * PLATFORM_FEE_PERCENT) / 100,
    );
    return {
      subtotal: estimatedSubtotal,
      discount: 0,
      platformFee,
      total: estimatedSubtotal + platformFee,
    };
  }, [voucherQuote, estimatedSubtotal]);

  const handleApplyVoucher = async () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      setVoucherError('Masukkan kode voucher terlebih dahulu.');
      return;
    }
    setVoucherError(null);
    setValidatingVoucher(true);
    try {
      const res = await voucherService.validateVouchers({
        items: items.map((i) => ({
          ticketTypeId: i.ticketTypeId,
          pricingPhaseId: i.pricingPhaseId,
          quantity: i.quantity,
        })),
        voucherCodes: [code],
      });
      setVoucherQuote(res.data);
      setVoucherCode(code);
    } catch (err: unknown) {
      setVoucherQuote(null);
      setVoucherCode('');
      setVoucherError(
        err instanceof Error
          ? err.message
          : 'Kode voucher tidak valid atau tidak memenuhi syarat.',
      );
    } finally {
      setValidatingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setVoucherInput('');
    setVoucherQuote(null);
    setVoucherCode('');
    setVoucherError(null);
  };

  const handleCheckout = async () => {
    if (authStatus !== 'authenticated') {
      router.push({
        pathname: '/(auth)/login',
        params: { redirect: '/checkout' },
      });
      return;
    }
    if (items.length === 0) return;

    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await orderService.checkout(
        {
          items: items.map((i) => ({
            ticketTypeId: i.ticketTypeId,
            pricingPhaseId: i.pricingPhaseId,
            quantity: i.quantity,
            ...(i.seatingType === 'SEATED' && i.rowLabel
              ? { rowLabel: i.rowLabel }
              : {}),
          })),
          ...(voucherCode ? { voucherCodes: [voucherCode] } : {}),
          paymentMethod,
        },
        idempotencyKey,
      );
      const orderId = res.data.id;
      clearCart();
      router.replace({
        pathname: '/payment/[orderId]',
        params: { orderId },
      });
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat pesanan. Silakan periksa kembali ketersediaan tiket.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!event || items.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={20} color={Palette.espresso} />
          </Pressable>
          <Text style={styles.topTitle}>Checkout</Text>
        </View>
        <View style={styles.pad}>
          <EmptyState
            icon={<Ticket size={28} color={Palette.caramel} />}
            title="Belum ada tiket dipilih"
            description="Pilih konser dan kategori tiket terlebih dahulu untuk melanjutkan checkout."
            actionLabel="Jelajahi Konser"
            onAction={() => router.replace('/(tabs)')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Palette.espresso} />
        </Pressable>
        <View>
          <Text style={styles.topKicker}>KONFIRMASI PESANAN</Text>
          <Text style={styles.topTitle}>Checkout Tiket</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {isNonCustomerRole ? (
            <View style={styles.warnBanner}>
              <AlertTriangle size={18} color={Palette.terracotta} />
              <Text style={styles.warnText}>
                Akun Anda saat ini tidak berstatus Pelanggan (USER). Backend Concert-Go mensyaratkan akun USER untuk melakukan checkout tiket.
              </Text>
            </View>
          ) : null}

          {submitError ? (
            <View style={styles.warnBanner}>
              <AlertTriangle size={18} color={Palette.terracotta} />
              <Text style={styles.warnText}>{submitError}</Text>
            </View>
          ) : null}

          {/* Event & Selected Tickets Summary */}
          <View style={styles.card}>
            <Text style={styles.sectionKicker}>RINGKASAN KONSER & TIKET</Text>
            <Text style={styles.eventTitle}>{event.name}</Text>
            <Text style={styles.eventMeta}>
              {formatFullDate(event.startTime)} · {event.location}, {event.city}
            </Text>

            <View style={styles.itemsList}>
              {items.map((item) => (
                <View key={item.ticketTypeId} style={styles.itemRow}>
                  <View style={styles.itemLeft}>
                    <Text style={styles.itemName}>
                      {item.ticketTypeName} × {item.quantity}
                    </Text>
                    <Text style={styles.itemSub}>
                      Fase {item.pricingPhaseName} · {formatIDR(item.unitPrice)} / tiket
                    </Text>
                    {item.seatingType === 'SEATED' ? (
                      <Text style={styles.seatTag}>
                        {item.rowLabel
                          ? `Preferensi Baris ${item.rowLabel} (kursi otomatis)`
                          : 'Kursi otomatis oleh sistem'}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={styles.itemPrice}>
                    {formatIDR(item.unitPrice * item.quantity)}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Buyer Details */}
          <View style={styles.card}>
            <View style={styles.cardTitleRow}>
              <User size={15} color={Palette.caramel} />
              <Text style={styles.sectionKicker}>DATA PEMESAN</Text>
            </View>
            <View style={styles.buyerBox}>
              <Text style={styles.buyerName}>{user?.name || 'Pelanggan'}</Text>
              <Text style={styles.buyerEmail}>{user?.email || '-'}</Text>
              <Text style={styles.buyerHint}>
                E-Ticket QR & ringkasan transaksi akan diterbitkan ke akun dan email ini.
              </Text>
            </View>
          </View>

          {/* Voucher Code Card */}
          <View style={styles.card}>
            <View style={styles.cardTitleRow}>
              <Tag size={15} color={Palette.caramel} />
              <Text style={styles.sectionKicker}>KODE VOUCHER (OPSIONAL)</Text>
            </View>

            {voucherQuote && voucherCode ? (
              <View style={styles.appliedVoucherBox}>
                <View style={styles.appliedLeft}>
                  <Check size={16} color={Palette.sage} />
                  <View>
                    <Text style={styles.appliedCode}>{voucherCode}</Text>
                    <Text style={styles.appliedDesc}>
                      Hemat {formatIDR(voucherQuote.discountAmount)}
                    </Text>
                  </View>
                </View>
                <Pressable onPress={handleRemoveVoucher} style={styles.removeBtn}>
                  <X size={16} color={Palette.terracotta} />
                </Pressable>
              </View>
            ) : (
              <View style={styles.voucherRow}>
                <TextInput
                  value={voucherInput}
                  onChangeText={(v) => setVoucherInput(v.toUpperCase())}
                  placeholder="Contoh: COKLAT10"
                  placeholderTextColor={Palette.latte}
                  autoCapitalize="characters"
                  style={styles.voucherInput}
                />
                <AppButton
                  title="Terapkan"
                  onPress={handleApplyVoucher}
                  loading={validatingVoucher}
                  variant="secondary"
                  size="sm"
                />
              </View>
            )}
            {voucherError ? (
              <Text style={styles.voucherErrText}>{voucherError}</Text>
            ) : null}
          </View>

          {/* Payment Method Selector */}
          <View style={styles.card}>
            <Text style={styles.sectionKicker}>METODE PEMBAYARAN</Text>
            <PaymentMethodSelector
              selected={paymentMethod}
              onSelect={setPaymentMethod}
            />
          </View>

          {/* Transparent Pricing Breakdown */}
          <View style={styles.card}>
            <Text style={styles.sectionKicker}>RINCIAN PEMBAYARAN</Text>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Subtotal Tiket</Text>
              <Text style={styles.billValue}>{formatIDR(pricing.subtotal)}</Text>
            </View>
            {pricing.discount > 0 ? (
              <View style={styles.billRow}>
                <Text style={[styles.billLabel, { color: Palette.sage }]}>
                  Diskon Voucher
                </Text>
                <Text style={[styles.billValue, { color: Palette.sage }]}>
                  -{formatIDR(pricing.discount)}
                </Text>
              </View>
            ) : null}
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>
                Biaya Layanan Platform ({PLATFORM_FEE_PERCENT}%)
              </Text>
              <Text style={styles.billValue}>
                {formatIDR(pricing.platformFee)}
              </Text>
            </View>
            <View style={styles.billDivider} />
            <View style={styles.billRow}>
              <Text style={styles.billTotalLabel}>Total Pembayaran</Text>
              <Text style={styles.billTotalValue}>
                {formatIDR(pricing.total)}
              </Text>
            </View>

            <View style={styles.secureNote}>
              <ShieldCheck size={15} color={Palette.sage} />
              <Text style={styles.secureNoteText}>
                Reservasi kursi dikunci selama 15 menit setelah pesanan dibuat.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Sticky Submit Footer */}
      <View style={styles.stickyFooter}>
        <View>
          <Text style={styles.stickyLabel}>Total Bayar</Text>
          <Text style={styles.stickyTotal}>{formatIDR(pricing.total)}</Text>
        </View>
        <AppButton
          title="Buat Pesanan & Bayar"
          onPress={handleCheckout}
          loading={submitting}
          disabled={isNonCustomerRole}
          variant="caramel"
          size="md"
          style={styles.payBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  flex: { flex: 1 },
  pad: { padding: 20 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Palette.bgCard,
    borderBottomWidth: 1,
    borderBottomColor: Palette.bgMuted,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  topTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    fontWeight: '800',
    color: Palette.espresso,
  },
  scroll: { padding: 16, paddingBottom: 115, gap: 14 },
  warnBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 13,
    borderRadius: Radii.md,
    backgroundColor: Palette.lowBg,
    borderWidth: 1,
    borderColor: 'rgba(154, 85, 48, 0.3)',
  },
  warnText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: Palette.terracotta,
  },
  card: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 16,
    gap: 12,
    ...Shadows.sm,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  sectionKicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  eventTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    fontWeight: '800',
    color: Palette.espresso,
  },
  eventMeta: { fontSize: 12.5, color: Palette.mocha, marginTop: -6 },
  itemsList: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: Palette.bgMuted,
    paddingTop: 10,
    gap: 10,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  itemLeft: { flex: 1, gap: 2 },
  itemName: { fontSize: 14, fontWeight: '700', color: Palette.espresso },
  itemSub: { fontSize: 12, color: Palette.mocha },
  seatTag: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.terracotta,
    marginTop: 2,
  },
  itemPrice: { fontSize: 14, fontWeight: '800', color: Palette.espresso },
  buyerBox: {
    backgroundColor: Palette.bgPrimary,
    borderRadius: Radii.md,
    padding: 12,
    gap: 3,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  buyerName: { fontSize: 14.5, fontWeight: '700', color: Palette.espresso },
  buyerEmail: { fontSize: 13, color: Palette.cocoa },
  buyerHint: { fontSize: 11.5, color: Palette.mocha, marginTop: 4 },
  voucherRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  voucherInput: {
    flex: 1,
    height: 44,
    borderRadius: Radii.sm + 2,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    backgroundColor: Palette.bgPrimary,
    paddingHorizontal: 13,
    fontFamily: Fonts?.mono,
    fontSize: 14,
    fontWeight: '700',
    color: Palette.espresso,
  },
  appliedVoucherBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: Radii.md,
    backgroundColor: Palette.sageBg,
    borderWidth: 1,
    borderColor: 'rgba(90, 110, 76, 0.28)',
  },
  appliedLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  appliedCode: {
    fontFamily: Fonts?.mono,
    fontSize: 14,
    fontWeight: '800',
    color: Palette.sage,
  },
  appliedDesc: { fontSize: 12, fontWeight: '600', color: Palette.sage },
  removeBtn: { padding: 6 },
  voucherErrText: { fontSize: 12.5, color: Palette.terracotta, fontWeight: '600' },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  billLabel: { fontSize: 13.5, color: Palette.cocoa },
  billValue: { fontSize: 13.5, fontWeight: '700', color: Palette.espresso },
  billDivider: {
    height: 1,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: Palette.bgMuted,
    marginVertical: 4,
  },
  billTotalLabel: { fontSize: 15, fontWeight: '800', color: Palette.espresso },
  billTotalValue: {
    fontFamily: Fonts?.serif,
    fontSize: 19,
    fontWeight: '800',
    color: Palette.espresso,
  },
  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 6,
  },
  secureNoteText: { flex: 1, fontSize: 12, color: Palette.sage, fontWeight: '600' },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Palette.espresso,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    ...Shadows.lg,
  },
  stickyLabel: { fontSize: 11, color: 'rgba(250, 246, 240, 0.72)' },
  stickyTotal: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    fontWeight: '800',
    color: Palette.gold,
  },
  payBtn: { minWidth: 170 },
});
