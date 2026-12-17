import { AlertCircle, Inbox, RefreshCw } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { Palette, Radii, Spacing } from '@/constants/theme';

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.box}>
      <View style={styles.iconCircle}>
        {icon ?? <Inbox size={26} color={Palette.caramel} />}
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.desc}>{description}</Text>
      {actionLabel && onAction ? (
        <AppButton
          title={actionLabel}
          onPress={onAction}
          variant="primary"
          size="sm"
          style={styles.btn}
        />
      ) : null}
    </View>
  );
}

export function ErrorState({
  title = 'Gagal Memuat Data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.box}>
      <View style={[styles.iconCircle, styles.iconError]}>
        <AlertCircle size={26} color={Palette.terracotta} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.desc}>{message}</Text>
      {onRetry ? (
        <AppButton
          title="Coba Lagi"
          onPress={onRetry}
          variant="secondary"
          size="sm"
          icon={<RefreshCw size={15} color={Palette.espresso} />}
          style={styles.btn}
        />
      ) : null}
    </View>
  );
}

export function SkeletonCard() {
  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonMedia} />
      <View style={styles.skeletonBody}>
        <View style={[styles.skeletonLine, { width: '32%', height: 11 }]} />
        <View style={[styles.skeletonLine, { width: '78%', height: 18 }]} />
        <View style={[styles.skeletonLine, { width: '56%', height: 13 }]} />
        <View style={styles.skeletonFooter}>
          <View style={[styles.skeletonLine, { width: '40%', height: 16 }]} />
          <View style={[styles.skeletonLine, { width: 96, height: 34, borderRadius: Radii.pill }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radii.lg,
    backgroundColor: Palette.bgCard,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    gap: 10,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  iconError: {
    backgroundColor: Palette.lowBg,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.espresso,
    textAlign: 'center',
  },
  desc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: Palette.mocha,
    textAlign: 'center',
    maxWidth: 300,
  },
  btn: {
    marginTop: 8,
  },
  skeletonCard: {
    borderRadius: Radii.lg,
    backgroundColor: Palette.bgCard,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
  },
  skeletonMedia: {
    height: 180,
    backgroundColor: Palette.bgMuted,
  },
  skeletonBody: {
    padding: Spacing.lg,
    gap: 10,
  },
  skeletonLine: {
    backgroundColor: Palette.bgSecondary,
    borderRadius: 6,
  },
  skeletonFooter: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Palette.bgMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
