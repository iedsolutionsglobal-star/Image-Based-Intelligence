import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LogOut, Shield, ChevronRight, FileText, Bell, Globe2, KeyRound, Users } from 'lucide-react-native';
import { theme, ROLES } from '../../src/theme';
import { Overline, H1, Body, Chip, Panel, Divider } from '../../src/ui';
import { useAuth } from '../../src/auth';
import { clearStaging } from '../../src/staging';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  const roleLabel = ROLES.find((r) => r.key === user?.role)?.label || user?.role || '—';

  const handleSignOut = () => {
    signOut().then(() => router.replace('/login'));
  };

  const isAdmin = user?.role === 'chamber_admin';

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="profile-screen">
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <Overline>OPERATOR PROFILE</Overline>
        <H1 style={{ marginTop: 4 }}>Identity</H1>

        <View style={styles.idCard}>
          <View style={styles.idCardHead}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(user?.name || 'NX').substring(0, 2).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.name}>{user?.name || 'Operator'}</Text>
              <Text style={styles.email}>{user?.email}</Text>
            </View>
            <Shield size={16} color={theme.colors.cyan} strokeWidth={1.5} />
          </View>
          <Divider />
          <View style={styles.idRow}>
            <Text style={styles.idLabel}>ROLE</Text>
            <Chip label={roleLabel} tone="cyan" />
          </View>
          <Divider />
          <View style={styles.idRow}>
            <Text style={styles.idLabel}>ORGANIZATION</Text>
            <Text style={styles.idValue}>{user?.organization || '—'}</Text>
          </View>
          <Divider />
          <View style={styles.idRow}>
            <Text style={styles.idLabel}>COUNTRY</Text>
            <Text style={styles.idValue}>{user?.country || '—'}</Text>
          </View>
          <Divider />
          <View style={styles.idRow}>
            <Text style={styles.idLabel}>CLEARANCE</Text>
            <Chip label="POLICY-GRADE" tone="saffron" />
          </View>
        </View>

        <Overline style={{ marginTop: 28 }}>ACCESS DOMAINS</Overline>
        <Panel style={{ padding: 0, marginTop: 10 }}>
          <Row icon={<Globe2 size={14} color={theme.colors.steelLight} strokeWidth={1.5} />} label="GLOBAL TRADE INTELLIGENCE" />
          <Divider />
          <Row icon={<FileText size={14} color={theme.colors.steelLight} strokeWidth={1.5} />} label="MoU LIFECYCLE ENGINE" />
          <Divider />
          <Row icon={<Bell size={14} color={theme.colors.steelLight} strokeWidth={1.5} />} label="STRATEGIC ALERTS & DORMANCY" />
        </Panel>

        {isAdmin && (
          <>
            <View style={styles.adminHead}>
              <Shield size={12} color={theme.colors.saffron} strokeWidth={1.5} />
              <Overline style={{ color: theme.colors.saffron }}>ADMIN CONSOLE</Overline>
            </View>
            <Panel style={{ padding: 0, marginTop: 10, borderLeftWidth: 3, borderLeftColor: theme.colors.saffron }}>
              <TouchableOpacity
                testID="admin-invites-link"
                style={styles.adminRow}
                onPress={() => router.push('/admin/invites')}
              >
                <KeyRound size={14} color={theme.colors.saffron} strokeWidth={1.5} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.adminLabel}>MANAGE INVITE CODES</Text>
                  <Text style={styles.adminSub}>Mint, view, and revoke access invites</Text>
                </View>
                <ChevronRight size={14} color={theme.colors.steel} strokeWidth={1.5} />
              </TouchableOpacity>
              <Divider />
              <TouchableOpacity
                testID="admin-users-link"
                style={styles.adminRow}
                onPress={() => router.push('/admin/users')}
              >
                <Users size={14} color={theme.colors.saffron} strokeWidth={1.5} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.adminLabel}>OPERATOR REGISTRY</Text>
                  <Text style={styles.adminSub}>View and deactivate user accounts</Text>
                </View>
                <ChevronRight size={14} color={theme.colors.steel} strokeWidth={1.5} />
              </TouchableOpacity>
            </Panel>
          </>
        )}

        <TouchableOpacity testID="signout-btn" onPress={handleSignOut} style={styles.logoutBtn}>
          <LogOut size={14} color={theme.colors.critical} strokeWidth={1.5} />
          <Text style={styles.logoutText}>TERMINATE SESSION</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.classified}>NXLP GRID • v1.0 • GUJARAT 2047</Text>
          <Text style={styles.tag}>From Delegations to Delivery</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <View style={styles.accessRow}>
      {icon}
      <Text style={styles.accessLabel}>{label}</Text>
      <ChevronRight size={14} color={theme.colors.steel} strokeWidth={1.5} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  idCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    marginTop: 18,
  },
  idCardHead: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  avatar: {
    width: 48, height: 48,
    borderWidth: 1, borderColor: theme.colors.cyan,
    backgroundColor: 'rgba(0,229,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: theme.colors.cyan, fontWeight: '700', letterSpacing: 2, fontSize: 14 },
  name: { color: theme.colors.textPrimary, fontSize: 16, fontWeight: '600' },
  email: { color: theme.colors.steelLight, fontSize: 11, marginTop: 3 },
  idRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  idLabel: { color: theme.colors.steel, fontSize: 10, letterSpacing: 1.6, fontWeight: '700' },
  idValue: { color: theme.colors.textPrimary, fontSize: 12, fontWeight: '500' },

  accessRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  accessLabel: { flex: 1, color: theme.colors.textPrimary, fontSize: 11, letterSpacing: 1.4, fontWeight: '600' },

  adminHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 28 },
  adminRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  adminLabel: { color: theme.colors.textPrimary, fontSize: 12, letterSpacing: 1.4, fontWeight: '700' },
  adminSub: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1, marginTop: 3 },

  logoutBtn: {
    marginTop: 28,
    borderWidth: 1, borderColor: theme.colors.critical, borderLeftWidth: 3,
    padding: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: 'rgba(239,68,68,0.04)',
  },
  logoutText: { color: theme.colors.critical, fontSize: 11, letterSpacing: 2, fontWeight: '700' },
  footer: { marginTop: 40, alignItems: 'center', gap: 4 },
  classified: { color: theme.colors.steel, fontSize: 9, letterSpacing: 2 },
  tag: { color: theme.colors.cyan, fontSize: 10, letterSpacing: 1.5, fontStyle: 'italic' },
});
