import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
  Alert, RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Users, Power } from 'lucide-react-native';
import { theme, ROLES } from '../../src/theme';
import { Overline, H1, Chip, Divider } from '../../src/ui';
import { api } from '../../src/api';
import { useAuth } from '../../src/auth';

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  organization?: string;
  country?: string;
  created_at: string;
  active: boolean;
};

export default function AdminUsers() {
  const router = useRouter();
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/users');
      setUsers(data);
    } catch (e: any) {
      Alert.alert('Access denied', e?.response?.data?.detail || 'Admin clearance required');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleActive = async (u: AdminUser) => {
    if (u.id === me?.id) {
      Alert.alert('Not allowed', 'You cannot deactivate your own account.');
      return;
    }
    setToggling(u.id);
    try {
      const { data } = await api.post(`/admin/users/${u.id}/toggle-active`);
      setUsers((prev) => prev.map((x) => x.id === u.id ? { ...x, active: data.active } : x));
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.detail || 'Could not update');
    } finally {
      setToggling(null);
    }
  };

  const activeCount = users.filter((u) => u.active).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="admin-users-screen">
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
        <Overline>OPERATOR REGISTRY</Overline>
        <H1 style={{ marginTop: 4 }}>Users</H1>
        <Text style={styles.subtitle}>{users.length} TOTAL • {activeCount} ACTIVE</Text>

        {loading ? (
          <ActivityIndicator color={theme.colors.cyan} style={{ marginTop: 20 }} />
        ) : (
          <View style={{ marginTop: 18 }}>
            {users.map((u) => {
              const roleLabel = ROLES.find((r) => r.key === u.role)?.label || u.role;
              const isSelf = u.id === me?.id;
              return (
                <View key={u.id} style={styles.userCard} testID={`user-${u.id}`}>
                  <View style={styles.userHead}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{u.name.substring(0, 2).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.name}>{u.name}{isSelf ? ' (YOU)' : ''}</Text>
                      <Text style={styles.email}>{u.email}</Text>
                    </View>
                    <Chip label={u.active ? 'ACTIVE' : 'DEACTIVATED'} tone={u.active ? 'positive' : 'critical'} />
                  </View>
                  <Divider />
                  <View style={styles.userMeta}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.metaLabel}>ROLE</Text>
                      <Text style={styles.metaValue}>{roleLabel}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.metaLabel}>ORG</Text>
                      <Text style={styles.metaValue} numberOfLines={1}>{u.organization || '—'}</Text>
                    </View>
                    <View>
                      <Text style={styles.metaLabel}>JOINED</Text>
                      <Text style={styles.metaValue}>{new Date(u.created_at).toLocaleDateString()}</Text>
                    </View>
                  </View>
                  {!isSelf ? (
                    <TouchableOpacity
                      testID={`toggle-${u.id}`}
                      onPress={() => toggleActive(u)}
                      disabled={toggling === u.id}
                      style={[styles.toggleBtn, { borderColor: u.active ? theme.colors.critical : theme.colors.positive }]}
                    >
                      {toggling === u.id ? (
                        <ActivityIndicator color={u.active ? theme.colors.critical : theme.colors.positive} />
                      ) : (
                        <>
                          <Power size={12} color={u.active ? theme.colors.critical : theme.colors.positive} strokeWidth={1.5} />
                          <Text style={[styles.toggleText, { color: u.active ? theme.colors.critical : theme.colors.positive }]}>
                            {u.active ? 'DEACTIVATE ACCESS' : 'REACTIVATE ACCESS'}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  ) : null}
                </View>
              );
            })}
          </View>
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
  userCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    marginBottom: 10,
  },
  userHead: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 8 },
  avatar: {
    width: 40, height: 40,
    borderWidth: 1, borderColor: theme.colors.cyan,
    backgroundColor: 'rgba(0,229,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: theme.colors.cyan, fontWeight: '700', letterSpacing: 1.5, fontSize: 12 },
  name: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '600' },
  email: { color: theme.colors.steelLight, fontSize: 11, marginTop: 2 },
  userMeta: { flexDirection: 'row', padding: 14, gap: 12 },
  metaLabel: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.4, fontWeight: '700' },
  metaValue: { color: theme.colors.textPrimary, fontSize: 11, marginTop: 4, fontWeight: '600' },
  toggleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1, borderTopWidth: 0, borderLeftWidth: 0, borderRightWidth: 0,
    paddingVertical: 10, marginHorizontal: 14, marginBottom: 14,
    borderWidth: 1,
  },
  toggleText: { fontSize: 10, letterSpacing: 1.5, fontWeight: '700' },
});
