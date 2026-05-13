import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
  TextInput, Alert, RefreshControl, Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Plus, Copy, Trash2, KeyRound, Check } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { theme } from '../../src/theme';
import { Overline, H1, Body, Chip, Panel, Divider } from '../../src/ui';
import { api } from '../../src/api';

type Invite = {
  code: string;
  label: string;
  role_hint: string;
  active: boolean;
  used_by: string | null;
  used_at: string | null;
  created_at: string;
};

export default function AdminInvites() {
  const router = useRouter();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [justCopied, setJustCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/invites');
      setInvites(data);
    } catch (e: any) {
      Alert.alert('Access denied', e?.response?.data?.detail || 'Admin clearance required');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const mintInvite = async () => {
    setCreating(true);
    try {
      const { data } = await api.post('/admin/invites', { label: newLabel || 'New invite' });
      setInvites((prev) => [data, ...prev]);
      setNewLabel('');
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.detail || 'Could not mint invite');
    } finally {
      setCreating(false);
    }
  };

  const copy = async (code: string) => {
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(code);
      } else {
        await Clipboard.setStringAsync(code);
      }
    } catch {}
    setJustCopied(code);
    setTimeout(() => setJustCopied(null), 2000);
  };

  const revoke = async (code: string) => {
    try {
      await api.delete(`/admin/invites/${code}`);
      setInvites((prev) => prev.map((i) => i.code === code ? { ...i, active: false } : i));
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.detail || 'Could not revoke');
    }
  };

  const stats = {
    total: invites.length,
    active: invites.filter((i) => i.active && !i.used_by).length,
    used: invites.filter((i) => i.used_by).length,
    revoked: invites.filter((i) => !i.active).length,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="admin-invites-screen">
      <View style={styles.topBar}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={18} color={theme.colors.cyan} strokeWidth={1.5} />
          <Text style={styles.backText}>BACK</Text>
        </TouchableOpacity>
        <Chip label="ADMIN" tone="saffron" />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.cyan} />}
      >
        <Overline>ACCESS CONTROL</Overline>
        <H1 style={{ marginTop: 4 }}>Invite Codes</H1>
        <Text style={styles.subtitle}>{stats.active} ACTIVE • {stats.used} CONSUMED • {stats.revoked} REVOKED</Text>

        <View style={styles.mintBox}>
          <Text style={styles.formLabel}>MINT NEW INVITE</Text>
          <TextInput
            testID="invite-label-input"
            value={newLabel}
            onChangeText={setNewLabel}
            placeholder="LABEL (e.g. JETRO DELEGATE, RAJKOT MSME LEAD)"
            placeholderTextColor={theme.colors.steel}
            style={styles.input}
            autoCapitalize="characters"
          />
          <TouchableOpacity
            testID="mint-invite-btn"
            onPress={mintInvite}
            disabled={creating}
            style={[styles.mintBtn, creating && { opacity: 0.6 }]}
          >
            {creating ? (
              <ActivityIndicator color={theme.colors.bg} />
            ) : (
              <>
                <Plus size={14} color={theme.colors.bg} strokeWidth={2} />
                <Text style={styles.mintBtnText}>GENERATE INVITE CODE</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <Overline style={{ marginTop: 28 }}>ACTIVE & HISTORICAL INVITES</Overline>

        {loading ? (
          <ActivityIndicator color={theme.colors.cyan} style={{ marginTop: 20 }} />
        ) : invites.length === 0 ? (
          <View style={styles.empty}>
            <KeyRound size={20} color={theme.colors.steel} strokeWidth={1.5} />
            <Text style={styles.emptyText}>NO INVITES YET</Text>
          </View>
        ) : (
          invites.map((inv) => {
            const status =
              !inv.active ? { label: 'REVOKED', tone: 'critical' as const } :
              inv.used_by ? { label: 'CONSUMED', tone: 'steel' as const } :
              { label: 'ACTIVE', tone: 'positive' as const };
            return (
              <View key={inv.code} style={styles.inviteCard} testID={`invite-${inv.code}`}>
                <View style={styles.inviteHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.codeText}>{inv.code}</Text>
                    {inv.label ? <Text style={styles.labelText}>{inv.label}</Text> : null}
                  </View>
                  <Chip label={status.label} tone={status.tone} />
                </View>
                <View style={styles.inviteMeta}>
                  <Text style={styles.metaText}>
                    CREATED {new Date(inv.created_at).toLocaleDateString()}
                    {inv.used_at ? ` • USED ${new Date(inv.used_at).toLocaleDateString()}` : ''}
                  </Text>
                </View>
                {inv.active && !inv.used_by ? (
                  <View style={styles.inviteActions}>
                    <TouchableOpacity
                      testID={`copy-${inv.code}`}
                      onPress={() => copy(inv.code)}
                      style={[styles.actionBtn, { borderColor: theme.colors.cyan }]}
                    >
                      {justCopied === inv.code ? (
                        <Check size={12} color={theme.colors.positive} strokeWidth={2} />
                      ) : (
                        <Copy size={12} color={theme.colors.cyan} strokeWidth={1.5} />
                      )}
                      <Text style={[styles.actionText, { color: justCopied === inv.code ? theme.colors.positive : theme.colors.cyan }]}>
                        {justCopied === inv.code ? 'COPIED' : 'COPY'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      testID={`revoke-${inv.code}`}
                      onPress={() => revoke(inv.code)}
                      style={[styles.actionBtn, { borderColor: theme.colors.critical }]}
                    >
                      <Trash2 size={12} color={theme.colors.critical} strokeWidth={1.5} />
                      <Text style={[styles.actionText, { color: theme.colors.critical }]}>REVOKE</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { color: theme.colors.cyan, letterSpacing: 2, fontSize: 11, fontWeight: '700' },
  subtitle: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.6, marginTop: 4, fontWeight: '600' },
  mintBox: {
    marginTop: 24,
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border, borderLeftWidth: 3, borderLeftColor: theme.colors.saffron,
    padding: 16,
  },
  formLabel: { color: theme.colors.saffron, fontSize: 10, letterSpacing: 1.8, fontWeight: '700', marginBottom: 10 },
  input: {
    borderWidth: 1, borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    color: theme.colors.textPrimary,
    paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 12, letterSpacing: 1,
  },
  mintBtn: {
    marginTop: 12, backgroundColor: theme.colors.saffron,
    paddingVertical: 12, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: 8,
  },
  mintBtnText: { color: theme.colors.bg, fontWeight: '700', letterSpacing: 1.8, fontSize: 12 },
  empty: { padding: 40, alignItems: 'center', gap: 10 },
  emptyText: { color: theme.colors.steel, fontSize: 11, letterSpacing: 1.5 },
  inviteCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    padding: 14, marginTop: 10,
  },
  inviteHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  codeText: { color: theme.colors.textPrimary, fontSize: 13, fontWeight: '700', letterSpacing: 1.5, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  labelText: { color: theme.colors.steelLight, fontSize: 11, marginTop: 4 },
  inviteMeta: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.colors.border },
  metaText: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.3, fontWeight: '600' },
  inviteActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6,
  },
  actionText: { fontSize: 10, letterSpacing: 1.5, fontWeight: '700' },
});
