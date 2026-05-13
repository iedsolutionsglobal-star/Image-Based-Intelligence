import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView,
  Platform, ActivityIndicator, ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { Lock, ShieldCheck } from 'lucide-react-native';
import { theme } from '../src/theme';
import { Overline, H1, Body, Chip } from '../src/ui';
import { verifyStagingPasscode } from '../src/staging';

export default function StagingGate() {
  const router = useRouter();
  const [passcode, setPasscode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    if (!passcode.trim()) {
      setError('Passcode required');
      return;
    }
    setBusy(true);
    const result = await verifyStagingPasscode(passcode.trim());
    setBusy(false);
    if (result.ok) {
      router.replace('/login');
    } else {
      setError(result.error || 'Invalid passcode');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Header brand mark */}
          <View style={styles.center}>
            <View style={styles.lockBox}>
              <Svg width={64} height={64} viewBox="0 0 64 64">
                <Circle cx="32" cy="32" r="30" stroke={theme.colors.cyan} strokeWidth="0.8" fill="none" />
                <Circle cx="32" cy="32" r="20" stroke={theme.colors.border} strokeWidth="0.6" fill="none" />
                <Line x1="32" y1="2" x2="32" y2="62" stroke={theme.colors.border} strokeWidth="0.4" />
                <Line x1="2" y1="32" x2="62" y2="32" stroke={theme.colors.border} strokeWidth="0.4" />
                <Path d="M32 32 L48 16" stroke={theme.colors.saffron} strokeWidth="1.5" />
                <Circle cx="32" cy="32" r="3" fill={theme.colors.saffron} />
              </Svg>
            </View>

            <Text style={styles.brand}>NXLP GRID</Text>
            <Text style={styles.tag}>Strategic Validation Environment</Text>
          </View>

          <View style={styles.bar} />

          <View style={styles.classificationBox} testID="classification-box">
            <View style={styles.classRow}>
              <Lock size={12} color={theme.colors.saffron} strokeWidth={2} />
              <Text style={styles.classLabel}>CLASSIFICATION</Text>
            </View>
            <Text style={styles.classValue}>RESTRICTED · STAGING · INVITE-ONLY</Text>
            <Text style={styles.classDesc}>
              This platform is undergoing strategic validation and ecosystem testing. Access is limited to authorized
              stakeholders. Unauthorized access is prohibited.
            </Text>
          </View>

          <Overline style={{ marginTop: 28 }}>STAGING ACCESS GATE</Overline>
          <H1 style={{ marginTop: 6 }}>Authorize Entry</H1>
          <Body style={{ marginTop: 6, marginBottom: 22 }}>
            Enter the staging passcode provided by your Chamber Administrator to proceed to the access console.
          </Body>

          <Text style={styles.fieldLabel}>STAGING PASSCODE</Text>
          <TextInput
            testID="staging-passcode-input"
            value={passcode}
            onChangeText={setPasscode}
            secureTextEntry
            autoCapitalize="characters"
            placeholder="NXLP-XXXXXXX-XXXX"
            placeholderTextColor={theme.colors.steel}
            style={styles.input}
          />

          {error ? (
            <View style={styles.errorBox} testID="staging-error">
              <Text style={styles.errorText}>{error.toUpperCase()}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            testID="staging-submit"
            onPress={onSubmit}
            disabled={busy}
            style={[styles.cta, busy && { opacity: 0.6 }]}
          >
            {busy ? (
              <ActivityIndicator color={theme.colors.bg} />
            ) : (
              <>
                <ShieldCheck size={14} color={theme.colors.bg} strokeWidth={2} />
                <Text style={styles.ctaText}>VERIFY & PROCEED</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.legalBox}>
            <Chip label="INVITE-ONLY" tone="saffron" />
            <Text style={styles.legalText}>
              All access attempts are logged. This is not a public service.
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.classified}>NXLP GRID · STRATEGIC INTELLIGENCE PLATFORM · {new Date().getFullYear()}</Text>
            <Text style={styles.contact}>For access requests: contact your Chamber Administrator</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { padding: 24, paddingBottom: 60 },
  center: { alignItems: 'center', marginTop: 24 },
  lockBox: {
    width: 96, height: 96,
    borderWidth: 1, borderColor: theme.colors.border,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  brand: { color: theme.colors.textPrimary, fontSize: 28, letterSpacing: 6, fontWeight: '300', marginTop: 18 },
  tag: { color: theme.colors.cyan, fontSize: 10, letterSpacing: 2.5, fontStyle: 'italic', marginTop: 6 },
  bar: { height: 1, backgroundColor: theme.colors.cyan, width: 60, marginVertical: 28, alignSelf: 'center' },
  classificationBox: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border, borderLeftWidth: 3, borderLeftColor: theme.colors.saffron,
    padding: 16,
  },
  classRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  classLabel: { color: theme.colors.saffron, fontSize: 10, letterSpacing: 2, fontWeight: '700' },
  classValue: { color: theme.colors.textPrimary, fontSize: 13, letterSpacing: 2, fontWeight: '600', marginTop: 8 },
  classDesc: { color: theme.colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 10 },
  fieldLabel: { color: theme.colors.textMuted, fontSize: 10, letterSpacing: 2, marginBottom: 8, fontWeight: '600' },
  input: {
    borderWidth: 1, borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    color: theme.colors.textPrimary,
    paddingHorizontal: 14, paddingVertical: 14,
    fontSize: 14, letterSpacing: 1.2,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    borderRadius: 2,
  },
  errorBox: {
    marginTop: 12,
    borderWidth: 1, borderColor: theme.colors.critical, borderLeftWidth: 3,
    padding: 12, backgroundColor: 'rgba(239,68,68,0.06)',
  },
  errorText: { color: theme.colors.critical, fontSize: 11, letterSpacing: 1.4, fontWeight: '600' },
  cta: {
    marginTop: 20,
    backgroundColor: theme.colors.cyan,
    paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: 2,
  },
  ctaText: { color: theme.colors.bg, fontWeight: '700', letterSpacing: 2, fontSize: 13 },
  legalBox: {
    marginTop: 22, flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  legalText: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.2, flex: 1, lineHeight: 14 },
  footer: { marginTop: 36, alignItems: 'center', gap: 4 },
  classified: { color: theme.colors.steel, fontSize: 9, letterSpacing: 2 },
  contact: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.3, marginTop: 4 },
});
