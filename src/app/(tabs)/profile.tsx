import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import {
  Camera,
  KeyRound,
  LogOut,
  Shield,
  Ticket,
  User as UserIcon,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PasswordChecklist } from '@/components/auth/PasswordChecklist';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { EmptyState } from '@/components/ui/StateViews';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { resolveMediaUrl } from '@/services/api-client';
import { authService } from '@/services/auth.service';
import { userService } from '@/services/user.service';
import { useAuthStore } from '@/store/auth.store';
import { useCheckoutStore } from '@/store/checkout.store';
import { useTicketCacheStore } from '@/store/ticket-cache.store';
import { formatShortDate } from '@/utils/format';
import { validatePasswordError } from '@/utils/password';

export default function ProfileTabScreen() {
  const user = useAuthStore((s) => s.user);
  const authStatus = useAuthStore((s) => s.status);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const clearCart = useCheckoutStore((s) => s.clearCart);
  const resetTicketCache = useTicketCacheStore((s) => s.reset);

  const [name, setName] = useState(user?.name ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [pickedAvatar, setPickedAvatar] = useState<{
    uri: string;
    mimeType?: string;
    fileName?: string;
  } | null>(null);

  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    setName(user?.name ?? '');
  }, [user?.name]);

  const handlePickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Izin Galeri Dibutuhkan',
        'Aktifkan izin galeri foto untuk memperbarui foto profil.',
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPickedAvatar({
        uri: asset.uri,
        mimeType: asset.mimeType ?? 'image/jpeg',
        fileName: asset.fileName ?? 'avatar.jpg',
      });
    }
  };

  const handleSaveProfile = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      Alert.alert('Validasi', 'Nama lengkap minimal 2 karakter.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await userService.updateProfile({
        name: trimmed,
        avatarUri: pickedAvatar?.uri,
        avatarMimeType: pickedAvatar?.mimeType,
        avatarFileName: pickedAvatar?.fileName,
      });
      await setUser(res.data);
      setPickedAvatar(null);
      Alert.alert('Berhasil', 'Profil Anda berhasil diperbarui.');
    } catch (err: unknown) {
      Alert.alert(
        'Gagal Memperbarui',
        err instanceof Error ? err.message : 'Gagal memperbarui profil.',
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword) {
      setPwError('Masukkan kata sandi saat ini.');
      return;
    }
    const passwordErr = validatePasswordError(newPassword);
    if (passwordErr) {
      setPwError(passwordErr);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setPwError(null);
    setSavingPw(true);
    try {
      await authService.changePassword(
        currentPassword,
        newPassword,
        confirmNewPassword,
      );
      setPwModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      Alert.alert('Berhasil', 'Kata sandi akun berhasil diperbarui.');
    } catch (err: unknown) {
      setPwError(
        err instanceof Error ? err.message : 'Gagal mengubah kata sandi.',
      );
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Keluar dari Akun?',
      'Anda perlu masuk kembali untuk melihat riwayat pesanan dan E-Ticket QR.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: async () => {
            clearCart();
            resetTicketCache();
            await logout();
            router.replace('/(tabs)');
          },
        },
      ],
    );
  };

  if (authStatus !== 'authenticated' || !user) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.kicker}>AKUN PELANGGAN</Text>
          <Text style={styles.title}>Profil Saya</Text>
        </View>
        <View style={styles.pad}>
          <EmptyState
            icon={<UserIcon size={28} color={Palette.caramel} />}
            title="Anda belum masuk"
            description="Masuk atau daftar akun Concert-Go untuk memesan tiket konser dan mengakses dompet E-Ticket."
            actionLabel="Masuk / Daftar"
            onAction={() => router.push('/(auth)/login')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const avatarUri = pickedAvatar?.uri || resolveMediaUrl(user.avatarUrl);
  const initial = user.name?.trim()?.[0]?.toUpperCase() || 'U';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerInline}>
          <Text style={styles.kicker}>AKUN PELANGGAN</Text>
          <Text style={styles.title}>Profil Saya</Text>
        </View>

        {/* Warm Espresso Profile Hero Card */}
        <View style={styles.heroCard}>
          <Pressable onPress={handlePickAvatar} style={styles.avatarWrap}>
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={styles.avatarImg}
                contentFit="cover"
              />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitial}>{initial}</Text>
              </View>
            )}
            <View style={styles.camBadge}>
              <Camera size={13} color={Palette.espresso} />
            </View>
          </Pressable>

          <View style={styles.heroInfo}>
            <Text style={styles.heroName}>{user.name}</Text>
            <Text style={styles.heroEmail}>{user.email}</Text>
            <Text style={styles.heroMember}>
              Bergabung {formatShortDate(user.createdAt)}
            </Text>
          </View>
        </View>

        {/* Edit Profile Card */}
        <View style={styles.card}>
          <Text style={styles.sectionKicker}>DATA DIRI</Text>
          <AppInput
            label="Nama Lengkap"
            value={name}
            onChangeText={setName}
            placeholder="Nama lengkap"
          />
          <AppInput
            label="Email"
            value={user.email}
            editable={false}
            helper="Email akun digunakan untuk pengiriman OTP & konfirmasi tiket."
          />
          <AppButton
            title="Simpan Perubahan"
            onPress={handleSaveProfile}
            loading={savingProfile}
            fullWidth
          />
        </View>

        {/* Shortcuts & Security */}
        <View style={styles.card}>
          <Text style={styles.sectionKicker}>KEAMANAN & AKSES CEPAT</Text>

          <Pressable
            onPress={() => router.push('/(tabs)/tickets')}
            style={styles.menuRow}
          >
            <Ticket size={18} color={Palette.caramel} />
            <Text style={styles.menuText}>Dompet E-Ticket QR Saya</Text>
          </Pressable>

          <Pressable
            onPress={() => setPwModalOpen(true)}
            style={styles.menuRow}
          >
            <KeyRound size={18} color={Palette.caramel} />
            <Text style={styles.menuText}>Ubah Kata Sandi</Text>
          </Pressable>
        </View>

        <AppButton
          title="Keluar dari Akun"
          onPress={handleLogout}
          variant="danger"
          fullWidth
          icon={<LogOut size={16} color={Palette.terracotta} />}
        />
      </ScrollView>

      {/* Change Password Modal */}
      <Modal
        visible={pwModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setPwModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Shield size={18} color={Palette.caramel} />
              <Text style={styles.modalTitle}>Ubah Kata Sandi</Text>
            </View>

            {pwError ? (
              <View style={styles.errBox}>
                <Text style={styles.errText}>{pwError}</Text>
              </View>
            ) : null}

            <AppInput
              label="Kata Sandi Saat Ini"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              isPassword
              placeholder="Masukkan kata sandi lama"
            />
            <AppInput
              label="Kata Sandi Baru"
              value={newPassword}
              onChangeText={setNewPassword}
              isPassword
              placeholder="Contoh: Konser2026!"
            />
            <AppInput
              label="Konfirmasi Kata Sandi Baru"
              value={confirmNewPassword}
              onChangeText={setConfirmNewPassword}
              isPassword
              placeholder="Ulangi kata sandi baru"
            />
            <PasswordChecklist
              password={newPassword}
              confirmPassword={confirmNewPassword}
            />

            <View style={styles.modalActions}>
              <AppButton
                title="Batal"
                onPress={() => setPwModalOpen(false)}
                variant="secondary"
                style={{ flex: 1 }}
              />
              <AppButton
                title="Simpan"
                onPress={handleChangePassword}
                loading={savingPw}
                variant="primary"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  pad: { padding: 18 },
  header: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 10 },
  headerInline: { marginBottom: 2 },
  kicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  title: {
    fontFamily: Fonts?.serif,
    fontSize: 25,
    fontWeight: '800',
    color: Palette.espresso,
  },
  scroll: { padding: 16, paddingBottom: 36, gap: 16 },
  heroCard: {
    backgroundColor: Palette.espresso,
    borderRadius: Radii.lg,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: Palette.goldBorder,
    ...Shadows.md,
  },
  avatarWrap: { position: 'relative' },
  avatarImg: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: Palette.gold,
  },
  avatarFallback: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Palette.cocoa,
    borderWidth: 2,
    borderColor: Palette.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: Fonts?.serif,
    fontSize: 26,
    fontWeight: '800',
    color: Palette.gold,
  },
  camBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Palette.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroInfo: { flex: 1, gap: 2 },
  heroName: {
    fontFamily: Fonts?.serif,
    fontSize: 20,
    fontWeight: '800',
    color: Palette.bgPrimary,
  },
  heroEmail: { fontSize: 13, color: 'rgba(250, 246, 240, 0.8)' },
  heroMember: {
    fontSize: 11.5,
    color: Palette.gold,
    fontWeight: '600',
    marginTop: 2,
  },
  card: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 16,
    gap: 14,
    ...Shadows.sm,
  },
  sectionKicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    backgroundColor: Palette.bgPrimary,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  menuText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.espresso,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: Palette.overlayDark,
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    padding: 20,
    gap: 14,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  modalTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 19,
    fontWeight: '800',
    color: Palette.espresso,
  },
  errBox: {
    backgroundColor: Palette.lowBg,
    borderRadius: Radii.sm,
    padding: 10,
  },
  errText: { fontSize: 12.5, fontWeight: '600', color: Palette.terracotta },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
