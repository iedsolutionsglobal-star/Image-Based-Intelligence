import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator,
  Dimensions, TouchableOpacity
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AlertTriangle, ArrowUpRight, Activity, Radio } from 'lucide-react-native';
import { theme } from '../../src/theme';
import { Overline, H1, H2, H3, Body, Mono, Panel, KPITile, Chip, Divider } from '../../src/ui';
import { api } from '../../src/api';
import { useAuth } from '../../src/auth';
import { WorldMap, COUNTRY_COORDS } from '../../src/WorldMap';

type DDI = {
  ddi_score: number;
  delegations_count: number;
  mous_count: number;
  active_partnerships: number;
  conversion_rate_pct: number;
  investment_realized_usd_m: number;
  exports_generated_usd_m: number;
  jobs_created: number;
  msmes_onboarded: number;
  tech_transfers_completed: number;
};

export default function CommandCenter() {
  const router = useRouter();
  const { user } = useAuth();
  const [ddi, setDDI] = useState<DDI | null>(null);
  const [alerts, setAlerts] = useState<any>(null);
  const [activity, setActivity] = useState<any[]>([]);
  const [delegations, setDelegations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [d, a, act, del] = await Promise.all([
        api.get('/dashboard/ddi'),
        api.get('/dashboard/alerts'),
        api.get('/dashboard/activity'),
        api.get('/delegations'),
      ]);
      setDDI(d.data);
      setAlerts(a.data);
      setActivity(act.data);
      setDelegations(del.data);
    } catch (e) {
      console.log('load error', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); load(); };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loader}>
          <ActivityIndicator color={theme.colors.cyan} />
          <Text style={styles.loaderText}>INITIALIZING GRID</Text>
        </View>
      </SafeAreaView>
    );
  }

  const pulses = delegations.slice(0, 8).map((d) => {
    const c = COUNTRY_COORDS[d.country];
    if (!c) return null;
    return {
      x: c.x, y: c.y,
      color: d.status === 'completed' ? theme.colors.cyan :
             d.status === 'in_progress' ? theme.colors.saffron :
             d.status === 'dormant' ? theme.colors.critical : theme.colors.steelLight,
    };
  }).filter(Boolean) as any[];

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="command-center-screen">
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.cyan} />}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Overline>NXLP GRID</Overline>
            <H1 style={{ marginTop: 4 }}>Command Center</H1>
            <View style={styles.subRow}>
              <Radio size={10} color={theme.colors.positive} strokeWidth={2} />
              <Text style={styles.liveText}>LIVE • {(user?.name || 'OPERATOR').toUpperCase()}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.ddiLabel}>DDI</Text>
            <Text style={styles.ddiScore}>{ddi?.ddi_score ?? 0}</Text>
            <Text style={styles.ddiUnit}>/100</Text>
          </View>
        </View>

        {/* World map */}
        <View style={styles.mapPanel}>
          <View style={styles.mapHeader}>
            <Overline>GLOBAL TRADE CORRIDORS</Overline>
            <Chip label={`${delegations.length} ACTIVE NODES`} tone="cyan" />
          </View>
          <View style={styles.mapWrap}>
            <WorldMap width={Dimensions.get('window').width - 64} height={210} pulses={pulses} />
          </View>
          <View style={styles.mapLegend}>
            <Legend dot={theme.colors.cyan} label="Completed" />
            <Legend dot={theme.colors.saffron} label="In Progress" />
            <Legend dot={theme.colors.critical} label="Dormant" />
            <Legend dot={theme.colors.steelLight} label="Scheduled" />
          </View>
        </View>

        {/* KPI Grid */}
        <Overline style={{ marginTop: 24, marginBottom: 10 }}>DELEGATION-TO-DELIVERY INDEX</Overline>
        <View style={styles.kpiRow}>
          <KPITile testID="kpi-investment" label="INVEST. REALIZED" value={`$${ddi?.investment_realized_usd_m ?? 0}`} unit="M" trend={{ dir: 'up', text: '▲ ACTIVE FLOW' }} />
          <View style={{ width: 8 }} />
          <KPITile testID="kpi-exports" label="EXPORTS GENERATED" value={`$${ddi?.exports_generated_usd_m ?? 0}`} unit="M" trend={{ dir: 'up', text: '▲ GROWTH +18%', color: theme.colors.cyan }} />
        </View>
        <View style={{ height: 8 }} />
        <View style={styles.kpiRow}>
          <KPITile testID="kpi-jobs" label="JOBS CREATED" value={(ddi?.jobs_created ?? 0).toLocaleString()} trend={{ dir: 'up', text: '▲ MOMENTUM' }} />
          <View style={{ width: 8 }} />
          <KPITile testID="kpi-conversion" label="MoU CONVERSION" value={`${ddi?.conversion_rate_pct ?? 0}`} unit="%" trend={{ dir: 'flat', text: `${ddi?.active_partnerships ?? 0} STRATEGIC` }} />
        </View>
        <View style={{ height: 8 }} />
        <View style={styles.kpiRow}>
          <KPITile testID="kpi-msmes" label="MSMEs ONBOARDED" value={ddi?.msmes_onboarded ?? 0} trend={{ dir: 'up', text: '▲ ECOSYSTEM', color: theme.colors.saffron }} />
          <View style={{ width: 8 }} />
          <KPITile testID="kpi-tech" label="TECH TRANSFERS" value={ddi?.tech_transfers_completed ?? 0} trend={{ dir: 'up', text: '▲ STRATEGIC' }} />
        </View>

        {/* Strategic Alerts */}
        {alerts?.dormant_mous?.length > 0 && (
          <>
            <View style={styles.sectionHead}>
              <Overline>STRATEGIC ALERTS</Overline>
              <Chip label={`${alerts.total_dormant} DORMANT`} tone="critical" />
            </View>
            {alerts.dormant_mous.slice(0, 3).map((m: any) => (
              <View key={m.id} style={[styles.alertCard, { borderLeftColor: m.level === 'critical' ? theme.colors.critical : theme.colors.saffron }]}>
                <AlertTriangle size={14} color={m.level === 'critical' ? theme.colors.critical : theme.colors.saffron} strokeWidth={1.5} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.alertTitle}>{m.title}</Text>
                  <Text style={styles.alertMeta}>
                    {m.country.toUpperCase()} • {m.stage.replace(/_/g, ' ').toUpperCase()} • {m.days_dormant} DAYS INACTIVE
                  </Text>
                </View>
              </View>
            ))}
          </>
        )}

        {/* Activity Feed */}
        <View style={styles.sectionHead}>
          <Overline>INTELLIGENCE FEED</Overline>
          <Activity size={12} color={theme.colors.steel} strokeWidth={1.5} />
        </View>
        <Panel style={{ padding: 0 }}>
          {activity.slice(0, 6).map((item, i) => (
            <View key={i}>
              <TouchableOpacity
                testID={`feed-item-${i}`}
                onPress={() => router.push(`/delegation/${item.id}`)}
                style={styles.feedRow}
              >
                <View style={[styles.feedDot, { backgroundColor: item.type === 'delegation' ? theme.colors.cyan : theme.colors.saffron }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.feedTitle}>{item.title}</Text>
                  <Text style={styles.feedMeta}>
                    {item.country.toUpperCase()} • {item.sector.toUpperCase()}{item.stage ? ` • ${item.stage.replace(/_/g, ' ').toUpperCase()}` : ''}
                  </Text>
                </View>
                <ArrowUpRight size={14} color={theme.colors.steel} strokeWidth={1.5} />
              </TouchableOpacity>
              {i < Math.min(activity.length, 6) - 1 ? <Divider /> : null}
            </View>
          ))}
        </Panel>

        <View style={styles.footer}>
          <Text style={styles.classified}>CLASSIFIED • STRATEGIC INTELLIGENCE • {new Date().getFullYear()}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Legend({ dot, label }: { dot: string; label: string }) {
  return (
    <View style={styles.legend}>
      <View style={[styles.legendDot, { backgroundColor: dot }]} />
      <Text style={styles.legendLabel}>{label.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { padding: 20, paddingBottom: 60 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loaderText: { color: theme.colors.cyan, fontSize: 11, letterSpacing: 3, marginTop: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  subRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  liveText: { color: theme.colors.positive, fontSize: 10, letterSpacing: 1.5, fontWeight: '700', marginLeft: 6 },
  headerRight: {
    alignItems: 'flex-end',
    borderWidth: 1,
    borderColor: theme.colors.cyan,
    padding: 12,
    minWidth: 110,
  },
  ddiLabel: { color: theme.colors.cyan, fontSize: 10, letterSpacing: 2, fontWeight: '700' },
  ddiScore: { color: theme.colors.textPrimary, fontSize: 36, fontWeight: '200', letterSpacing: -1, marginTop: 2 },
  ddiUnit: { color: theme.colors.steel, fontSize: 10, letterSpacing: 1.5 },
  mapPanel: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    padding: 14,
  },
  mapHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  mapWrap: { alignItems: 'center', justifyContent: 'center', marginVertical: 4 },
  mapLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8, borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: 10 },
  legend: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  legendLabel: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.4, fontWeight: '600' },
  kpiRow: { flexDirection: 'row' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 10 },
  alertCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.graphite,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderWidth: 1, borderColor: theme.colors.border,
    alignItems: 'flex-start',
  },
  alertTitle: { color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600' },
  alertMeta: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1, marginTop: 4, fontWeight: '600' },
  feedRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  feedDot: { width: 6, height: 6, borderRadius: 0, marginRight: 12 },
  feedTitle: { color: theme.colors.textPrimary, fontSize: 13, fontWeight: '500' },
  feedMeta: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.2, marginTop: 3, fontWeight: '600' },
  footer: { marginTop: 32, alignItems: 'center' },
  classified: { color: theme.colors.steel, fontSize: 9, letterSpacing: 2 },
});
