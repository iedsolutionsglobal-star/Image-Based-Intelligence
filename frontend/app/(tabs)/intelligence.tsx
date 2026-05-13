import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sparkles, Send, AlertTriangle } from 'lucide-react-native';
import { theme } from '../../src/theme';
import { Overline, H1, H3, Body, Chip, Panel, KPITile, Divider } from '../../src/ui';
import { api } from '../../src/api';

const SECTORS = ['Aerospace', 'Defence', 'Semiconductors', 'Marine', 'Energy', 'AI', 'Forging'];

export default function IntelligenceScreen() {
  const [ddi, setDDI] = useState<any>(null);
  const [alerts, setAlerts] = useState<any>(null);
  const [country, setCountry] = useState('Japan');
  const [sector, setSector] = useState('Aerospace');
  const [requirement, setRequirement] = useState('Precision Tier-2 aero forging supplier with NDT certification for global OEM supply.');
  const [running, setRunning] = useState(false);
  const [aiResult, setAIResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [d, a] = await Promise.all([
          api.get('/dashboard/ddi'),
          api.get('/dashboard/alerts'),
        ]);
        setDDI(d.data);
        setAlerts(a.data);
      } catch {}
    })();
  }, []);

  const runAI = async () => {
    setRunning(true);
    setError(null);
    setAIResult(null);
    try {
      const { data } = await api.post('/ai/recommend', {
        delegation_country: country,
        sector,
        requirement,
      });
      setAIResult(data);
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'AI engine unavailable');
    } finally {
      setRunning(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="intelligence-screen">
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <Overline>STRATEGIC INTELLIGENCE</Overline>
        <H1 style={{ marginTop: 4 }}>Intelligence Hub</H1>
        <Text style={styles.subtitle}>AI ORCHESTRATION • DDI • POLICY SIGNALS</Text>

        {/* DDI Composite */}
        {ddi && (
          <View style={styles.ddiPanel}>
            <View style={styles.ddiRow}>
              <View>
                <Text style={styles.ddiCaption}>DELEGATION-TO-DELIVERY INDEX</Text>
                <Text style={styles.ddiBig}>{ddi.ddi_score}<Text style={styles.ddiOf}>/100</Text></Text>
                <Text style={styles.ddiSub}>{ddi.active_partnerships} STRATEGIC PARTNERSHIPS • {ddi.conversion_rate_pct}% CONVERSION</Text>
              </View>
              <View style={styles.barWrap}>
                {[0,1,2,3,4,5,6,7,8,9].map((i) => {
                  const filled = i < Math.floor(ddi.ddi_score / 10);
                  return <View key={i} style={[styles.bar, { backgroundColor: filled ? theme.colors.cyan : theme.colors.border }]} />;
                })}
              </View>
            </View>
            <Divider />
            <View style={styles.miniKpiRow}>
              <MiniKPI label="INVEST" value={`$${ddi.investment_realized_usd_m}M`} />
              <MiniKPI label="EXPORT" value={`$${ddi.exports_generated_usd_m}M`} />
              <MiniKPI label="JOBS" value={ddi.jobs_created.toLocaleString()} />
              <MiniKPI label="MSMEs" value={ddi.msmes_onboarded} />
            </View>
          </View>
        )}

        {/* AI Matchmaking */}
        <View style={styles.aiHeader}>
          <Sparkles size={14} color={theme.colors.saffron} strokeWidth={1.5} />
          <Text style={styles.aiHeaderText}>AI MATCHMAKING ENGINE</Text>
          <Chip label="CLAUDE SONNET 4.5" tone="saffron" />
        </View>

        <Panel style={{ marginTop: 10 }}>
          <Text style={styles.formLabel}>FOREIGN DELEGATION COUNTRY</Text>
          <TextInput
            testID="ai-country"
            value={country}
            onChangeText={setCountry}
            style={styles.input}
            placeholderTextColor={theme.colors.steel}
          />

          <Text style={[styles.formLabel, { marginTop: 14 }]}>SECTOR</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 6 }}>
            {SECTORS.map((s) => (
              <TouchableOpacity
                key={s}
                testID={`ai-sector-${s}`}
                onPress={() => setSector(s)}
                style={[styles.sectorBtn, sector === s && styles.sectorBtnActive]}
              >
                <Text style={[styles.sectorBtnText, sector === s && styles.sectorBtnTextActive]}>{s.toUpperCase()}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.formLabel, { marginTop: 14 }]}>STRATEGIC REQUIREMENT</Text>
          <TextInput
            testID="ai-requirement"
            value={requirement}
            onChangeText={setRequirement}
            multiline
            style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
            placeholderTextColor={theme.colors.steel}
          />

          <TouchableOpacity
            testID="ai-run"
            onPress={runAI}
            disabled={running}
            style={[styles.runBtn, running && { opacity: 0.6 }]}
          >
            {running ? (
              <ActivityIndicator color={theme.colors.bg} />
            ) : (
              <>
                <Send size={14} color={theme.colors.bg} strokeWidth={2} />
                <Text style={styles.runBtnText}>RUN MATCHMAKING</Text>
              </>
            )}
          </TouchableOpacity>
        </Panel>

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error.toUpperCase()}</Text>
          </View>
        )}

        {aiResult && (
          <View style={{ marginTop: 18 }} testID="ai-result">
            <Overline>STRATEGIC BRIEF</Overline>
            <View style={styles.briefBox}>
              <Text style={styles.briefText}>{aiResult.summary}</Text>
            </View>
            <Overline style={{ marginTop: 18 }}>RECOMMENDED PARTNERS</Overline>
            {aiResult.recommendations?.map((rec: any, i: number) => (
              <View key={i} style={styles.recCard} testID={`ai-rec-${i}`}>
                <View style={styles.recHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recName}>{rec.name}</Text>
                    <Text style={styles.recMeta}>
                      {(rec.type || '').toUpperCase()}{rec.district ? ` • ${rec.district.toUpperCase()}` : ''}
                    </Text>
                  </View>
                  <View style={styles.matchBox}>
                    <Text style={styles.matchValue}>{rec.match_score}</Text>
                    <Text style={styles.matchPct}>%</Text>
                  </View>
                </View>
                <Text style={styles.recRationale}>{rec.rationale}</Text>
                {rec.next_step ? (
                  <View style={styles.nextStep}>
                    <Text style={styles.nextLabel}>NEXT STEP</Text>
                    <Text style={styles.nextText}>{rec.next_step}</Text>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Alerts feed */}
        {alerts?.dormant_mous?.length > 0 && (
          <>
            <View style={{ marginTop: 28, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={14} color={theme.colors.critical} strokeWidth={1.5} />
              <Overline>DORMANCY DETECTION</Overline>
            </View>
            <Panel style={{ padding: 0, marginTop: 10 }}>
              {alerts.dormant_mous.map((m: any, i: number) => (
                <View key={m.id}>
                  <View style={styles.dormRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.dormTitle}>{m.title}</Text>
                      <Text style={styles.dormMeta}>{m.country.toUpperCase()} • STAGE: {m.stage.replace(/_/g, ' ').toUpperCase()}</Text>
                    </View>
                    <View style={[styles.dormBadge, { borderColor: m.level === 'critical' ? theme.colors.critical : theme.colors.saffron }]}>
                      <Text style={[styles.dormDays, { color: m.level === 'critical' ? theme.colors.critical : theme.colors.saffron }]}>
                        {m.days_dormant}d
                      </Text>
                    </View>
                  </View>
                  {i < alerts.dormant_mous.length - 1 && <Divider />}
                </View>
              ))}
            </Panel>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function MiniKPI({ label, value }: { label: string; value: any }) {
  return (
    <View style={styles.miniKPI}>
      <Text style={styles.miniLabel}>{label}</Text>
      <Text style={styles.miniValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  subtitle: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.8, marginTop: 4, fontWeight: '600' },
  ddiPanel: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.cyan,
    borderLeftWidth: 3,
    padding: 18,
    marginTop: 18,
  },
  ddiRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 },
  ddiCaption: { color: theme.colors.cyan, fontSize: 9, letterSpacing: 2, fontWeight: '700' },
  ddiBig: { color: theme.colors.textPrimary, fontSize: 56, fontWeight: '200', letterSpacing: -2, lineHeight: 60 },
  ddiOf: { color: theme.colors.steel, fontSize: 16 },
  ddiSub: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.3, fontWeight: '600' },
  barWrap: { flexDirection: 'row', gap: 3, alignItems: 'flex-end' },
  bar: { width: 4, height: 32, backgroundColor: theme.colors.border },
  miniKpiRow: { flexDirection: 'row', marginTop: 14, gap: 4 },
  miniKPI: { flex: 1, alignItems: 'flex-start', padding: 6, borderLeftWidth: 1, borderLeftColor: theme.colors.border },
  miniLabel: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.3, fontWeight: '700' },
  miniValue: { color: theme.colors.textPrimary, fontSize: 14, marginTop: 3, fontWeight: '600' },

  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 28 },
  aiHeaderText: { color: theme.colors.saffron, fontSize: 11, letterSpacing: 2, fontWeight: '700', flex: 1 },

  formLabel: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.6, fontWeight: '700', marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    color: theme.colors.textPrimary,
    paddingHorizontal: 12, paddingVertical: 10,
    fontSize: 13,
  },
  sectorBtn: {
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: 12, paddingVertical: 6, marginRight: 4,
  },
  sectorBtnActive: { borderColor: theme.colors.saffron, backgroundColor: 'rgba(255,184,0,0.08)' },
  sectorBtnText: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.4, fontWeight: '700' },
  sectorBtnTextActive: { color: theme.colors.saffron },

  runBtn: {
    marginTop: 18,
    backgroundColor: theme.colors.saffron,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row', justifyContent: 'center', gap: 8,
  },
  runBtnText: { color: theme.colors.bg, fontWeight: '700', letterSpacing: 2, fontSize: 12 },

  errorBox: {
    marginTop: 16,
    borderWidth: 1, borderColor: theme.colors.critical, borderLeftWidth: 3,
    padding: 12, backgroundColor: 'rgba(239,68,68,0.06)',
  },
  errorText: { color: theme.colors.critical, fontSize: 11, letterSpacing: 1.4, fontWeight: '600' },

  briefBox: {
    marginTop: 8,
    backgroundColor: theme.colors.graphite,
    borderLeftWidth: 3, borderLeftColor: theme.colors.cyan,
    borderWidth: 1, borderColor: theme.colors.border,
    padding: 14,
  },
  briefText: { color: theme.colors.textPrimary, fontSize: 13, lineHeight: 20 },
  recCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    padding: 14, marginTop: 10,
  },
  recHead: { flexDirection: 'row', alignItems: 'center' },
  recName: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '600' },
  recMeta: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.3, marginTop: 3, fontWeight: '600' },
  matchBox: {
    borderWidth: 1, borderColor: theme.colors.cyan,
    paddingHorizontal: 10, paddingVertical: 4,
    flexDirection: 'row', alignItems: 'baseline',
    backgroundColor: 'rgba(0,229,255,0.08)',
  },
  matchValue: { color: theme.colors.cyan, fontSize: 18, fontWeight: '700' },
  matchPct: { color: theme.colors.cyan, fontSize: 10, marginLeft: 2 },
  recRationale: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 10, lineHeight: 17 },
  nextStep: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.colors.border },
  nextLabel: { color: theme.colors.saffron, fontSize: 9, letterSpacing: 1.5, fontWeight: '700' },
  nextText: { color: theme.colors.textPrimary, fontSize: 12, marginTop: 4, lineHeight: 17 },

  dormRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  dormTitle: { color: theme.colors.textPrimary, fontSize: 13, fontWeight: '500' },
  dormMeta: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.2, marginTop: 3, fontWeight: '600' },
  dormBadge: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4 },
  dormDays: { fontSize: 12, fontWeight: '700' },
});
