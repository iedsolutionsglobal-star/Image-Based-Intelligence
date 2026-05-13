import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { theme, ROLES } from '../src/theme';
import { login, register } from '../src/api';
import { useAuth } from '../src/auth';
import { Overline, H1, Body, Chip } from '../src/ui';

export default function Login() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('admin@nxlpgrid.in');
  const [password, setPassword] = useState('NxlpGrid@2047');
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [role, setRole] = useState('chamber_admin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === 'signin') {
        await login(email.trim(), password);
      } else {
        if (!name.trim()) throw new Error('Name required');
        if (!inviteCode.trim()) throw new Error('Invite code required');
        await register({
          name: name.trim(), email: email.trim(), password, role, organization,
          invite_code: inviteCode.trim(),
        } as any);
      }
      await refresh();
      router.replace('/(tabs)');
    } catch (e: any) {
      setError(e?.response?.data?.detail || e?.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Brand mark */}
          <View style={styles.brandRow}>
            <Svg width={42} height={42} viewBox="0 0 42 42">
              <Circle cx="21" cy="21" r="19" stroke={theme.colors.cyan} strokeWidth="0.8" fill="none" />
              <Circle cx="21" cy="21" r="12" stroke={theme.colors.border} strokeWidth="0.6" fill="none" />
              <Line x1="21" y1="2" x2="21" y2="40" stroke={theme.colors.border} strokeWidth="0.4" />
              <Line x1="2" y1="21" x2="40" y2="21" stroke={theme.colors.border} strokeWidth="0.4" />
              <Path d="M21 21 L31 11" stroke={theme.colors.saffron} strokeWidth="1.2" />
              <Circle cx="21" cy="21" r="2" fill={theme.colors.saffron} />
            </Svg>
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.brand}>NXLP GRID</Text>
              <Text style={styles.tag}>From Delegations to Delivery</Text>
            </View>
          </View>

          <View style={styles.bar} />

          <Overline>{mode === 'signin' ? 'AUTHORIZED ACCESS' : 'NEW USER ONBOARDING'}</Overline>
          <H1 style={{ marginTop: 8, marginBottom: 6 }}>
            {mode === 'signin' ? 'Command Console' : 'Onboard to GRID'}
          </H1>
          <Body style={{ marginBottom: 24 }}>
            Strategic industrial intelligence for Chambers, Governments and Industrial Ecosystems.
          </Body>

          {mode === 'signup' && (
            <>
              <Field label="Invite Code (required)" value={inviteCode} onChangeText={setInviteCode} autoCapitalize="characters" testID="signup-invite" />
              <Field label="Full Name" value={name} onChangeText={setName} testID="signup-name" />
              <Field label="Organization" value={organization} onChangeText={setOrganization} testID="signup-org" />
              <Overline style={{ marginTop: 6, marginBottom: 8 }}>Select Role</Overline>
              <View style={styles.roleGrid}>
                {ROLES.map((r) => (
                  <TouchableOpacity
                    key={r.key}
                    testID={`role-${r.key}`}
                    onPress={() => setRole(r.key)}
                    style={[styles.roleBtn, role === r.key && styles.roleBtnActive]}
                  >
                    <Text style={[styles.roleText, role === r.key && styles.roleTextActive]}>
                      {r.label.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            testID="auth-email"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            testID="auth-password"
          />

          {error ? (
            <View style={styles.errorBox} testID="auth-error">
              <Text style={styles.errorText}>{error.toUpperCase()}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            testID="auth-submit"
            style={[styles.cta, busy && { opacity: 0.6 }]}
            disabled={busy}
            onPress={onSubmit}
          >
            {busy ? (
              <ActivityIndicator color={theme.colors.bg} />
            ) : (
              <Text style={styles.ctaText}>
                {mode === 'signin' ? '◢ ENTER COMMAND CENTER' : '◢ CREATE ACCESS'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            testID="auth-switch-mode"
            onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
            style={{ marginTop: 16, alignItems: 'center' }}
          >
            <Text style={styles.switchText}>
              {mode === 'signin' ? 'NEW USER → REGISTER' : 'EXISTING USER → SIGN IN'}
            </Text>
          </TouchableOpacity>

          {mode === 'signin' && (
            <View style={styles.demoBox}>
              <Chip label="DEMO ACCESS" tone="saffron" />
              <Text style={styles.demoText}>
                admin@nxlpgrid.in{'\n'}NxlpGrid@2047
              </Text>
            </View>
          )}

          {mode === 'signup' && (
            <View style={styles.demoBox}>
              <Chip label="INVITE-ONLY" tone="saffron" />
              <Text style={styles.demoText}>
                Registration requires a valid invite code{'\n'}issued by a Chamber Administrator.
              </Text>
            </View>
          )}

          <View style={styles.footer}>
            <Text style={styles.classified}>CLASSIFICATION: STRATEGIC • INDUSTRIAL • POLICY-GRADE</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, testID, ...props }: any) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label.toUpperCase()}</Text>
      <TextInput
        testID={testID}
        placeholderTextColor={theme.colors.steel}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { padding: 24, paddingBottom: 60 },
  brandRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  brand: { color: theme.colors.textPrimary, fontSize: 22, letterSpacing: 4, fontWeight: '300' },
  tag: { color: theme.colors.cyan, fontSize: 10, letterSpacing: 2, fontStyle: 'italic', marginTop: 2 },
  bar: { height: 1, backgroundColor: theme.colors.cyan, width: 60, marginVertical: 24 },
  field: { marginBottom: 16 },
  fieldLabel: { color: theme.colors.textMuted, fontSize: 10, letterSpacing: 2, marginBottom: 8, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    color: theme.colors.textPrimary,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14,
    borderRadius: 2,
  },
  roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  roleBtn: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 2,
  },
  roleBtnActive: { borderColor: theme.colors.cyan, backgroundColor: 'rgba(0,229,255,0.08)' },
  roleText: { color: theme.colors.textSecondary, fontSize: 10, letterSpacing: 1.5, fontWeight: '600' },
  roleTextActive: { color: theme.colors.cyan },
  cta: {
    marginTop: 12,
    backgroundColor: theme.colors.cyan,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 2,
  },
  ctaText: { color: theme.colors.bg, fontWeight: '700', letterSpacing: 2, fontSize: 13 },
  switchText: { color: theme.colors.saffron, fontSize: 11, letterSpacing: 2, fontWeight: '600' },
  errorBox: {
    borderWidth: 1, borderColor: theme.colors.critical,
    borderLeftWidth: 3,
    padding: 12, marginBottom: 8,
    backgroundColor: 'rgba(239,68,68,0.08)',
  },
  errorText: { color: theme.colors.critical, fontSize: 11, letterSpacing: 1.5, fontWeight: '600' },
  demoBox: {
    marginTop: 32, padding: 16,
    borderWidth: 1, borderColor: theme.colors.border, borderLeftWidth: 3, borderLeftColor: theme.colors.saffron,
    backgroundColor: theme.colors.surface,
  },
  demoText: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 10, lineHeight: 18, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  footer: { marginTop: 40, alignItems: 'center' },
  classified: { color: theme.colors.steel, fontSize: 9, letterSpacing: 2 },
});
