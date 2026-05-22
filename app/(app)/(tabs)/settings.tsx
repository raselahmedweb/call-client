import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Image, TextInput, Alert, Switch,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { showMessage } from 'react-native-flash-message';
import * as ImagePicker from 'expo-image-picker';
import { useAppDispatch, useAppSelector } from '../../../hooks/redux';
import { logout, updateProfile, setUser } from '../../../store/slices/authSlice';
import { useTheme } from '../../../hooks/useTheme';
import { Spacing, Typography, Radius } from '../../../constants/theme';
import { api } from '../../../services/api';
import { mediaService } from '../../../services/media';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const { user, isLoading } = useAppSelector((s) => s.auth);

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const s = styles(colors);

  const handleSaveProfile = async () => {
    const result = await dispatch(updateProfile({ fullName: fullName.trim(), bio: bio.trim() }));
    if (updateProfile.fulfilled.match(result)) {
      showMessage({ message: 'Profile updated', type: 'success' });
      setEditing(false);
    } else {
      showMessage({ message: 'Failed to update profile', type: 'danger' });
    }
  };

  const handlePickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled || !result.assets[0]) return;

    setIsUploadingAvatar(true);
    try {
      const formData = new FormData();
      const asset = result.assets[0];
      formData.append('avatar', {
        uri: asset.uri,
        name: 'avatar.jpg',
        type: 'image/jpeg',
      } as any);

      const updatedUser = await api.upload<typeof user>('/users/me/avatar', formData);
      if (updatedUser) dispatch(setUser(updatedUser));
      showMessage({ message: 'Avatar updated', type: 'success' });
    } catch (err: any) {
      showMessage({ message: err.message ?? 'Upload failed', type: 'danger' });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => dispatch(logout()),
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete('/users/me');
              dispatch(logout());
            } catch (err: any) {
              showMessage({ message: err.message, type: 'danger' });
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={s.scroll}>
        {/* Header */}
        <View style={[s.header, { borderBottomColor: colors.border }]}>
          <Text style={[s.headerTitle, { color: colors.text }]}>Settings</Text>
          <TouchableOpacity onPress={() => setEditing((v) => !v)}>
            <Text style={[s.editBtn, { color: colors.primary }]}>
              {editing ? 'Cancel' : 'Edit'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Avatar + profile */}
        <View style={[s.profileCard, { backgroundColor: colors.surface }]}>
          <TouchableOpacity onPress={handlePickAvatar} disabled={isUploadingAvatar} style={s.avatarWrap}>
            {user?.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} style={s.avatar} />
            ) : (
              <View style={[s.avatarPlaceholder, { backgroundColor: colors.primaryLight }]}>
                <Text style={s.avatarInitial}>{(user?.fullName ?? 'U')[0].toUpperCase()}</Text>
              </View>
            )}
            <View style={[s.cameraOverlay, { backgroundColor: colors.primary }]}>
              <Text style={{ fontSize: 14 }}>📷</Text>
            </View>
          </TouchableOpacity>

          {editing ? (
            <View style={s.editFields}>
              <Text style={[s.fieldLabel, { color: colors.textSecondary }]}>Name</Text>
              <TextInput
                style={[s.fieldInput, { color: colors.text, borderColor: colors.border }]}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Full Name"
                placeholderTextColor={colors.textMuted}
              />
              <Text style={[s.fieldLabel, { color: colors.textSecondary }]}>Bio</Text>
              <TextInput
                style={[s.fieldInput, { color: colors.text, borderColor: colors.border }]}
                value={bio}
                onChangeText={setBio}
                placeholder="About me…"
                placeholderTextColor={colors.textMuted}
                maxLength={160}
                multiline
              />
              <TouchableOpacity
                style={[s.saveBtn, { backgroundColor: colors.primary }, isLoading && { opacity: 0.6 }]}
                onPress={handleSaveProfile}
                disabled={isLoading}
              >
                <Text style={s.saveBtnText}>{isLoading ? 'Saving…' : 'Save Changes'}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={s.profileInfo}>
              <Text style={[s.profileName, { color: colors.text }]}>{user?.fullName}</Text>
              <Text style={[s.profileBio, { color: colors.textSecondary }]}>
                {user?.bio || 'No bio set'}
              </Text>
              <Text style={[s.profileMeta, { color: colors.textMuted }]}>{user?.email}</Text>
              <Text style={[s.profileMeta, { color: colors.textMuted }]}>{user?.phoneNumber}</Text>
            </View>
          )}
        </View>

        {/* Actions */}
        <View style={[s.section, { backgroundColor: colors.surface }]}>
          <SectionItem
            label="Log out"
            icon="🚪"
            onPress={handleLogout}
            colors={colors}
            danger={false}
          />
          <View style={[s.separator, { backgroundColor: colors.border }]} />
          <SectionItem
            label="Delete Account"
            icon="🗑"
            onPress={handleDeleteAccount}
            colors={colors}
            danger
          />
        </View>

        <Text style={[s.versionText, { color: colors.textMuted }]}>ChatApp v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionItem({
  label, icon, onPress, colors, danger,
}: {
  label: string; icon: string; onPress: () => void; colors: any; danger: boolean;
}) {
  return (
    <TouchableOpacity
      style={{ flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, gap: Spacing.md }}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text style={{ fontSize: Typography.sizes.md, color: danger ? colors.danger : colors.text, flex: 1 }}>
        {label}
      </Text>
      <Text style={{ color: colors.textMuted }}>›</Text>
    </TouchableOpacity>
  );
}

const styles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1 },
    scroll: { paddingBottom: 40 },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerTitle: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold },
    editBtn: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold },
    profileCard: {
      margin: Spacing.lg, borderRadius: Radius.lg,
      padding: Spacing.xl, alignItems: 'center', gap: Spacing.lg,
    },
    avatarWrap: { position: 'relative' },
    avatar: { width: 90, height: 90, borderRadius: 45 },
    avatarPlaceholder: { width: 90, height: 90, borderRadius: 45, alignItems: 'center', justifyContent: 'center' },
    avatarInitial: { color: '#fff', fontSize: 36, fontWeight: Typography.weights.bold },
    cameraOverlay: {
      position: 'absolute', bottom: 0, right: 0,
      width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    },
    profileInfo: { alignItems: 'center', gap: Spacing.xs },
    profileName: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold },
    profileBio: { fontSize: Typography.sizes.sm, textAlign: 'center' },
    profileMeta: { fontSize: Typography.sizes.xs },
    editFields: { width: '100%', gap: Spacing.sm },
    fieldLabel: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.medium },
    fieldInput: {
      borderBottomWidth: 1, paddingVertical: Spacing.sm,
      fontSize: Typography.sizes.md,
    },
    saveBtn: {
      height: 44, borderRadius: Radius.md,
      alignItems: 'center', justifyContent: 'center', marginTop: Spacing.sm,
    },
    saveBtnText: { color: '#fff', fontWeight: Typography.weights.semibold, fontSize: Typography.sizes.md },
    section: { marginHorizontal: Spacing.lg, borderRadius: Radius.lg, overflow: 'hidden' },
    separator: { height: StyleSheet.hairlineWidth, marginLeft: Spacing.lg + 20 + Spacing.md },
    versionText: { textAlign: 'center', fontSize: Typography.sizes.xs, marginTop: Spacing.xxl },
  });
