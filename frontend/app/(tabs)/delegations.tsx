import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  ActivityIndicator, RefreshControl, FlatList
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Search, Filter, ChevronRight } from 'lucide-react-native';
import { theme } from '../../src/theme';
import { Overline, H1, Body, Chip } from '../../src/ui';
import { api } from '../../src/api';

const STATUS_TONES: any = {
  scheduled: 'steel',
  in_progress: 'saffron',
  completed: 'cyan',
  dormant: 'critical',
};

const FILTERS = ['ALL', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'DORMANT'];

export default function DelegationsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('ALL');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/delegations');
      setItems(data);
    } catch {}
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = items.filter((d) => {
    if (filter !== 'ALL' && d.status.toUpperCase() !== filter) return false;
    if (q && !`${d.title} ${d.country} ${d.sector}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="delegations-screen">
      <View style={styles.header}>
        <Overline>FOREIGN DELEGATIONS</Overline>
        <H1 style={{ marginTop: 4 }}>Delegation Registry</H1>
        <Text style={styles.subtitle}>{items.length} TRACKED • {items.filter(i => i.status === 'completed').length} COMPLETED</Text>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Search size={14} color={theme.colors.steel} strokeWidth={1.5} />
          <TextInput
            testID="delegations-search"
            placeholder="SEARCH COUNTRY, SECTOR, TITLE…"
            placeholderTextColor={theme.colors.steel}
            style={styles.searchInput}
            value={q}
            onChangeText={setQ}
            autoCapitalize="none"
          />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            testID={`filter-${f}`}
            onPress={() => setFilter(f)}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.loader}><ActivityIndicator color={theme.colors.cyan} /></View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.colors.cyan} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`delegation-${item.id}`}
              style={styles.card}
              onPress={() => router.push(`/delegation/${item.id}`)}
            >
              <View style={styles.cardTopRow}>
                <View style={styles.flagBox}>
                  <Text style={styles.flagText}>{item.country_code}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.cardMeta}>{item.country.toUpperCase()} • {item.sector.toUpperCase()}</Text>
                </View>
                <ChevronRight size={16} color={theme.colors.steel} strokeWidth={1.5} />
              </View>
              <View style={styles.cardDivider} />
              <View style={styles.cardBottomRow}>
                <View style={styles.dataCell}>
                  <Text style={styles.dataLabel}>INVEST</Text>
                  <Text style={styles.dataValue}>${item.expected_investment_usd_m}M</Text>
                </View>
                <View style={styles.dataCell}>
                  <Text style={styles.dataLabel}>JOBS</Text>
                  <Text style={styles.dataValue}>{item.expected_jobs.toLocaleString()}</Text>
                </View>
                <View style={styles.dataCell}>
                  <Text style={styles.dataLabel}>DATE</Text>
                  <Text style={styles.dataValue}>{item.visit_date}</Text>
                </View>
                <View style={[styles.dataCell, { flex: 0, alignItems: 'flex-end' }]}>
                  <Chip label={item.status.replace('_', ' ')} tone={STATUS_TONES[item.status] || 'steel'} />
                  {item.strategic_importance === 'critical' ? (
                    <Chip label="CRITICAL" tone="saffron" style={{ marginTop: 4 }} />
                  ) : null}
                </View>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>NO DELEGATIONS MATCH CURRENT FILTERS</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  subtitle: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.8, marginTop: 4, fontWeight: '600' },
  searchRow: { paddingHorizontal: 20, marginTop: 4 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: 12, paddingVertical: 10,
    gap: 10,
  },
  searchInput: { flex: 1, color: theme.colors.textPrimary, fontSize: 12, letterSpacing: 1.2 },
  filterRow: { paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  filterChip: {
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: 12, paddingVertical: 7,
    marginRight: 8,
  },
  filterChipActive: { borderColor: theme.colors.cyan, backgroundColor: 'rgba(0,229,255,0.06)' },
  filterText: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.5, fontWeight: '700' },
  filterTextActive: { color: theme.colors.cyan },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    padding: 14,
    marginBottom: 10,
  },
  cardTopRow: { flexDirection: 'row', alignItems: 'center' },
  flagBox: {
    width: 36, height: 36,
    borderWidth: 1, borderColor: theme.colors.cyan,
    backgroundColor: 'rgba(0,229,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  flagText: { color: theme.colors.cyan, fontWeight: '700', fontSize: 12, letterSpacing: 1 },
  cardTitle: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '600' },
  cardMeta: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.4, marginTop: 4, fontWeight: '600' },
  cardDivider: { height: 1, backgroundColor: theme.colors.border, marginVertical: 12 },
  cardBottomRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  dataCell: { flex: 1 },
  dataLabel: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.4, fontWeight: '600' },
  dataValue: { color: theme.colors.textPrimary, fontSize: 12, marginTop: 3, fontWeight: '600' },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: theme.colors.steel, fontSize: 11, letterSpacing: 1.5 },
});
