import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, Image, Alert, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { showMessage } from 'react-native-flash-message';
import { useAppDispatch, useAppSelector } from '../../../hooks/redux';
import {
  fetchContacts, addContact, removeContact,
} from '../../../store/slices/contactSlice';
import { getOrCreateDirectChat } from '../../../store/slices/chatSlice';
import { useTheme } from '../../../hooks/useTheme';
import { Spacing, Typography, Radius } from '../../../constants/theme';
import type { Contact } from '../../../types';

export default function ContactsScreen() {
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const { contacts, isLoading } = useAppSelector((s) => s.contacts);
  const presence = useAppSelector((s) => s.presence.onlineUsers);

  const [addPhone, setAddPhone] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const s = styles(colors);

  useEffect(() => { dispatch(fetchContacts()); }, []);

  const handleAddContact = async () => {
    const phone = addPhone.trim();
    if (!phone) return;

    setIsAdding(true);
    const result = await dispatch(addContact({ phoneNumber: phone }));
    setIsAdding(false);

    if (addContact.fulfilled.match(result)) {
      showMessage({ message: 'Contact added', type: 'success' });
      setAddPhone('');
      setShowAddForm(false);
    } else {
      showMessage({ message: result.payload as string ?? 'User not found', type: 'danger' });
    }
  };

  const handleRemove = (contact: Contact) => {
    Alert.alert(
      'Remove Contact',
      `Remove ${contact.fullName} from your contacts?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => dispatch(removeContact(contact.id)),
        },
      ]
    );
  };

  const handleOpenChat = async (contact: Contact) => {
    const result = await dispatch(getOrCreateDirectChat(contact.id));
    if (getOrCreateDirectChat.fulfilled.match(result)) {
      router.push({ pathname: '/(app)/chat/[chatId]', params: { chatId: result.payload.id } });
    }
  };

  const renderItem = useCallback(({ item }: { item: Contact }) => {
    const isOnline = presence[item.id]?.isOnline ?? item.isOnline;

    return (
      <TouchableOpacity style={s.item} onPress={() => handleOpenChat(item)} activeOpacity={0.7}>
        <View style={s.avatarWrap}>
          {item.avatarUrl ? (
            <Image source={{ uri: item.avatarUrl }} style={s.avatar} />
          ) : (
            <View style={[s.avatarPlaceholder, { backgroundColor: colors.primaryLight }]}>
              <Text style={s.avatarInitial}>{item.fullName[0].toUpperCase()}</Text>
            </View>
          )}
          {isOnline && (
            <View style={[s.onlineDot, { backgroundColor: colors.online, borderColor: colors.background }]} />
          )}
        </View>

        <View style={s.info}>
          <Text style={[s.name, { color: colors.text }]}>{item.nickname ?? item.fullName}</Text>
          <Text style={[s.phone, { color: colors.textSecondary }]}>{item.phoneNumber}</Text>
        </View>

        <TouchableOpacity onPress={() => handleRemove(item)} style={s.removeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={{ color: colors.danger, fontSize: 20 }}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }, [presence]);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[s.header, { borderBottomColor: colors.border }]}>
        <Text style={[s.headerTitle, { color: colors.text }]}>Contacts</Text>
        <TouchableOpacity onPress={() => setShowAddForm((v) => !v)} style={s.addBtn}>
          <Text style={[s.addBtnText, { color: colors.primary }]}>{showAddForm ? 'Cancel' : '+ Add'}</Text>
        </TouchableOpacity>
      </View>

      {/* Add contact form */}
      {showAddForm && (
        <View style={[s.addForm, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TextInput
            style={[s.addInput, { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border }]}
            value={addPhone}
            onChangeText={setAddPhone}
            placeholder="+1234567890"
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
            autoFocus
          />
          <TouchableOpacity
            style={[s.addSubmitBtn, { backgroundColor: colors.primary }, isAdding && { opacity: 0.6 }]}
            onPress={handleAddContact}
            disabled={isAdding}
          >
            {isAdding
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={s.addSubmitText}>Add</Text>
            }
          </TouchableOpacity>
        </View>
      )}

      {/* List */}
      <FlatList
        data={contacts}
        keyExtractor={(c) => c.id}
        renderItem={renderItem}
        refreshing={isLoading}
        onRefresh={() => dispatch(fetchContacts())}
        ItemSeparatorComponent={() => (
          <View style={[s.separator, { backgroundColor: colors.border }]} />
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View style={s.empty}>
              <Text style={s.emptyEmoji}>👥</Text>
              <Text style={[s.emptyText, { color: colors.textSecondary }]}>
                No contacts yet.{'\n'}Tap "+ Add" to add someone by phone number.
              </Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1 },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerTitle: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold },
    addBtn: { padding: Spacing.xs },
    addBtnText: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold },
    addForm: {
      flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
      padding: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth,
    },
    addInput: {
      flex: 1, height: 44, borderRadius: Radius.md,
      paddingHorizontal: Spacing.md, fontSize: Typography.sizes.md, borderWidth: 1,
    },
    addSubmitBtn: {
      height: 44, paddingHorizontal: Spacing.lg, borderRadius: Radius.md,
      alignItems: 'center', justifyContent: 'center', minWidth: 60,
    },
    addSubmitText: { color: '#fff', fontWeight: Typography.weights.semibold },
    item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
    avatarWrap: { position: 'relative', marginRight: Spacing.md },
    avatar: { width: 48, height: 48, borderRadius: 24 },
    avatarPlaceholder: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    avatarInitial: { color: '#fff', fontSize: Typography.sizes.lg, fontWeight: Typography.weights.bold },
    onlineDot: { position: 'absolute', bottom: 1, right: 1, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
    info: { flex: 1 },
    name: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold, marginBottom: 2 },
    phone: { fontSize: Typography.sizes.sm },
    removeBtn: { padding: Spacing.xs },
    separator: { height: StyleSheet.hairlineWidth, marginLeft: 76 },
    empty: { alignItems: 'center', paddingTop: 80, paddingHorizontal: Spacing.xxl },
    emptyEmoji: { fontSize: 48, marginBottom: Spacing.lg },
    emptyText: { fontSize: Typography.sizes.md, textAlign: 'center', lineHeight: 24 },
  });
