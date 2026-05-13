import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, MapPin, Calendar, Users, TrendingUp } from 'lucide-react-native';
import { theme, STAGES } from '../../src/theme';
import { Overline, H1, H2, H3, Body, Chip, Panel, KPITile, Divider } from '../../src/ui';
import { LifecycleStepper } from '../../src/Lifecycle';
import { api } from '../../src/api';

const STATUS_TONES: any = {
  scheduled: 'steel',
  in_progress: 'saffron',
  completed: 'cyan',
  dormant: 'critical',
};

export default function DelegationDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState<string | null>(null);

  const load = async () => {
    try {
      const { data } = await api.get(`/delegations/${id}`);
      setData(data);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);

  const advanceMou = async (mouId: string, nextStage: string) => {
    setAdvancing(mouId);
    try {
      await api.post(`/mous/${mouId}/advance`, { stage: nextStage, note: 'Advanced via Command Console' });
      await load();
    } catch {
      Alert.alert('Error', 'Could not advance stage');
    } finally {
      setAdvancing(null);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loader}><ActivityIndicator color={theme.colors.cyan} /></View>
      </SafeAreaView>
    );
  }
  if (!data) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loader}><Text style={styles.notFound}>DELEGATION NOT FOUND</Text></View>
      </SafeAreaView>
    );
  }

  const totalOutcomes = (data.outcomes || []).reduce((acc: any, o: any) => ({
    invest: (acc.invest || 0) + (o.investment_realized_usd_m || 0),
    exports: (acc.exports || 0) + (o.exports_generated_usd_m || 0),
    jobs: (acc.jobs || 0) + (o.jobs_created || 0),
    msmes: (acc.msmes || 0) + (o.msmes_onboarded || 0),
  }), {});

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="delegation-detail">
      <View style={styles.topBar}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={18} color={theme.colors.cyan} strokeWidth={1.5} />
          <Text style={styles.backText}>BACK</Text>
        </TouchableOpacity>
        <Chip label={data.status.replace('_', ' ')} tone={STATUS_TONES[data.status] || 'steel'} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <View style={styles.hero}>
          <View style={styles.flagBox}>
            <Text style={styles.flagText}>{data.country_code}</Text>
          </View>
          <Overline style={{ marginTop: 14 }}>{data.country.toUpperCase()} • {data.sector.toUpperCase()}</Overline>
          <H1 style={{ marginTop: 6 }}>{data.title}</H1>
          <Text style={styles.summary}>{data.summary}</Text>
          <View style={styles.heroMeta}>
            <View style={styles.metaItem}>
              <Calendar size={11} color={theme.colors.steel} strokeWidth={1.5} />
              <Text style={styles.metaText}>{data.visit_date}</Text>
            </View>
            <View style={styles.metaItem}>
              <Users size={11} color={theme.colors.steel} strokeWidth={1.5} />
              <Text style={styles.metaText}>{data.participants_count} PARTICIPANTS</Text>
            </View>
            <View style={styles.metaItem}>
              <MapPin size={11} color={theme.colors.steel} strokeWidth={1.5} />
              <Text style={styles.metaText}>{data.lead_organization}</Text>
            </View>
          </View>
        </View>

        <Overline style={{ marginTop: 26 }}>EXPECTED OUTCOMES</Overline>
        <View style={styles.kpiRow}>
          <KPITile label="INVESTMENT" value={`$${data.expected_investment_usd_m}M`} />
          <View style={{ width: 8 }} />
          <KPITile label="JOBS" value={data.expected_jobs.toLocaleString()} />
        </View>

        {data.outcomes?.length > 0 && (
          <>
            <Overline style={{ marginTop: 22 }}>REALIZED IMPACT</Overline>
            <View style={styles.kpiRow}>
              <KPITile label="INVEST. REALIZED" value={`$${(totalOutcomes.invest || 0).toFixed(0)}M`} trend={{ dir: 'up', text: '▲ FLOWING', color: theme.colors.cyan }} />
              <View style={{ width: 8 }} />
              <KPITile label="EXPORTS" value={`$${(totalOutcomes.exports || 0).toFixed(0)}M`} trend={{ dir: 'up', text: '▲ ACTIVE' }} />
            </View>
            <View style={{ height: 8 }} />
            <View style={styles.kpiRow}>
              <KPITile label="JOBS CREATED" value={(totalOutcomes.jobs || 0).toLocaleString()} />
              <View style={{ width: 8 }} />
              <KPITile label="MSMEs ONBOARDED" value={totalOutcomes.msmes || 0} />
            </View>
          </>
        )}

        {/* MoUs */}
        {data.mous?.map((mou: any, idx: number) => {
          const currentIdx = STAGES.findIndex((s) => s.key === mou.current_stage);
          const nextStage = STAGES[currentIdx + 1];
          return (
            <View key={mou.id} style={styles.mouBlock} testID={`mou-${mou.id}`}>
              <View style={styles.mouHeader}>
                <View style={{ flex: 1 }}>
                  <Overline>MoU #{idx + 1}</Overline>
                  <H2 style={{ marginTop: 4 }}>{mou.title}</H2>
                </View>
                <Chip label={mou.strategic_importance} tone={mou.strategic_importance === 'critical' ? 'saffron' : 'cyan'} />
              </View>

              <View style={styles.mouMeta}>
                <Pair label="EXPECTED INVEST." value={`$${mou.expected_investment_usd_m}M`} />
                <Pair label="EXPORT IMPACT" value={`$${mou.export_impact_usd_m}M`} />
                <Pair label="TIMELINE" value={`${mou.expected_timeline_months}mo`} />
              </View>

              {mou.production_potential ? (
                <View style={styles.detailBlock}>
                  <Text style={styles.detailLabel}>PRODUCTION POTENTIAL</Text>
                  <Text style={styles.detailText}>{mou.production_potential}</Text>
                </View>
              ) : null}
              {mou.technology_transfer ? (
                <View style={styles.detailBlock}>
                  <Text style={styles.detailLabel}>TECHNOLOGY TRANSFER</Text>
                  <Text style={styles.detailText}>{mou.technology_transfer}</Text>
                </View>
              ) : null}

              <Overline style={{ marginTop: 20 }}>LIFECYCLE</Overline>
              <View style={{ marginTop: 8 }}>
                <LifecycleStepper currentStage={mou.current_stage} />
              </View>

              {nextStage ? (
                <TouchableOpacity
                  testID={`advance-${mou.id}`}
                  style={[styles.advanceBtn, advancing === mou.id && { opacity: 0.6 }]}
                  disabled={advancing === mou.id}
                  onPress={() => advanceMou(mou.id, nextStage.key)}
                >
                  {advancing === mou.id ? (
                    <ActivityIndicator color={theme.colors.bg} />
                  ) : (
                    <>
                      <Text style={styles.advanceText}>ADVANCE → {nextStage.label.toUpperCase()}</Text>
                      <ChevronRight size={14} color={theme.colors.bg} strokeWidth={2} />
                    </>
                  )}
                </TouchableOpacity>
              ) : (
                <View style={[styles.advanceBtn, { backgroundColor: theme.colors.positive }]}>
                  <Text style={styles.advanceText}>◉ STRATEGIC PARTNERSHIP ACHIEVED</Text>
                </View>
              )}

              {mou.stakeholders?.length > 0 ? (
                <View style={{ marginTop: 16 }}>
                  <Text style={styles.detailLabel}>STAKEHOLDERS</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {mou.stakeholders.map((s: string) => (
                      <Chip key={s} label={s} tone="steel" />
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}

        {(!data.mous || data.mous.length === 0) && (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>NO MoUs ATTACHED TO THIS DELEGATION YET</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Pair({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.pairBox}>
      <Text style={styles.pairLabel}>{label}</Text>
      <Text style={styles.pairValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  notFound: { color: theme.colors.critical, letterSpacing: 2, fontSize: 12 },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { color: theme.colors.cyan, letterSpacing: 2, fontSize: 11, fontWeight: '700' },
  hero: { paddingTop: 12 },
  flagBox: {
    width: 56, height: 56,
    borderWidth: 1, borderColor: theme.colors.cyan,
    backgroundColor: 'rgba(0,229,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  flagText: { color: theme.colors.cyan, fontSize: 18, fontWeight: '700', letterSpacing: 1 },
  summary: { color: theme.colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 10 },
  heroMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 14 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.3, fontWeight: '600' },
  kpiRow: { flexDirection: 'row', marginTop: 10 },
  mouBlock: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    padding: 18, marginTop: 24,
  },
  mouHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  mouMeta: { flexDirection: 'row', marginTop: 14, gap: 8 },
  pairBox: { flex: 1, padding: 10, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.bg },
  pairLabel: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.3, fontWeight: '700' },
  pairValue: { color: theme.colors.textPrimary, fontSize: 13, marginTop: 4, fontWeight: '600' },
  detailBlock: { marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.colors.border },
  detailLabel: { color: theme.colors.saffron, fontSize: 9, letterSpacing: 1.6, fontWeight: '700' },
  detailText: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 5, lineHeight: 17 },
  advanceBtn: {
    marginTop: 16,
    backgroundColor: theme.colors.cyan,
    paddingVertical: 14,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6,
  },
  advanceText: { color: theme.colors.bg, fontWeight: '700', letterSpacing: 1.5, fontSize: 11 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: theme.colors.steel, fontSize: 11, letterSpacing: 1.5 },
});
