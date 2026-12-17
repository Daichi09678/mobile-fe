import { Check } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Fonts, Palette, Radii } from '@/constants/theme';
import { evaluatePassword } from '@/utils/password';

interface PasswordChecklistProps {
  password: string;
  confirmPassword?: string;
}

export function PasswordChecklist({
  password,
  confirmPassword,
}: PasswordChecklistProps) {
  const checks = evaluatePassword(password);
  const hasCase = checks.hasLower && checks.hasUpper;
  const showConfirm = confirmPassword !== undefined;
  const hasMatch = Boolean(password) && password === confirmPassword;

  const rows = [
    { ok: checks.hasMinLength, label: 'Minimal 8 karakter' },
    { ok: hasCase, label: 'Wajib huruf besar (A–Z) & huruf kecil (a–z)' },
    { ok: checks.hasDigit, label: 'Wajib mengandung angka (0–9)' },
    {
      ok: checks.hasSpecial,
      label: 'Wajib karakter khusus (! @ # $ % ^ & * . ?)',
    },
    ...(showConfirm
      ? [{ ok: hasMatch, label: 'Konfirmasi kata sandi cocok' }]
      : []),
  ];

  return (
    <View style={styles.box}>
      {rows.map((row) => (
        <View key={row.label} style={styles.row}>
          <Check size={14} color={row.ok ? Palette.sage : Palette.latte} />
          <Text style={[styles.text, row.ok && styles.textOk]}>
            {row.label}
          </Text>
        </View>
      ))}
      <View style={styles.exampleBox}>
        <Text style={styles.exampleLabel}>Contoh kata sandi valid: </Text>
        <Text style={styles.exampleCode}>Konser2026!</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: Palette.bgSecondary,
    borderRadius: Radii.sm + 2,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    padding: 12,
    gap: 7,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  text: {
    flex: 1,
    fontSize: 12.5,
    color: Palette.mocha,
    lineHeight: 17,
  },
  textOk: {
    color: Palette.sage,
    fontWeight: '700',
  },
  exampleBox: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: Palette.bgMuted,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  exampleLabel: {
    fontSize: 12,
    color: Palette.cocoa,
    fontWeight: '600',
  },
  exampleCode: {
    fontFamily: Fonts?.mono,
    fontSize: 12.5,
    fontWeight: '800',
    color: Palette.terracotta,
  },
});
