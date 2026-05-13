import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, G, Text as SvgText } from 'react-native-svg';
import { theme } from '../../src/theme';
import { Overline, H1, Body, Chip, Panel } from '../../src/ui';
import { api } from '../../src/api';

const SECTORS = ['Aerospace', 'Defence', 'Semiconductors', 'Marine', 'Forging', 'AI', 'Energy'];

export default function CapabilityScreen() {
  const [nodes, setNodes] = useState<any[]>([]);
  const [heatmap, setHeatmap] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'heatmap' | 'graph' | 'list'>('heatmap');
  const [sectorFilter, setSectorFilter] = useState<string>('ALL');

  useEffect(() => {
    (async () => {
      try {
        const [n, h] = await Promise.all([
          api.get('/capability/nodes'),
          api.get('/capability/heatmap'),
        ]);
        setNodes(n.data);
        setHeatmap(h.data);
      } catch {}
      finally { setLoading(false); }
    })();
  }, []);

  const districts = useMemo(() => {
    return Array.from(new Set(heatmap.map((r) => r.district))).sort();
  }, [heatmap]);

  const cellMap: Record<string, any> = {};
  heatmap.forEach((r) => { cellMap[`${r.sector}|${r.district}`] = r; });

  const filteredNodes = sectorFilter === 'ALL'
    ? nodes
    : nodes.filter((n) => n.sector === sectorFilter);

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loader}><ActivityIndicator color={theme.colors.cyan} /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="capability-screen">
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <Overline>GUJARAT CAPABILITY ENGINE</Overline>
        <H1 style={{ marginTop: 4 }}>Capability Map</H1>
        <Text style={styles.subtitle}>{nodes.length} CAPABILITY NODES • {districts.length} DISTRICTS • {SECTORS.length} SECTORS</Text>

        {/* View toggle */}
        <View style={styles.toggleRow}>
          {(['heatmap', 'graph', 'list'] as const).map((v) => (
            <TouchableOpacity
              key={v}
              testID={`view-${v}`}
              onPress={() => setView(v)}
              style={[styles.toggleBtn, view === v && styles.toggleBtnActive]}
            >
              <Text style={[styles.toggleText, view === v && styles.toggleTextActive]}>
                {v === 'heatmap' ? 'SECTOR MATRIX' : v === 'graph' ? 'NETWORK GRAPH' : 'NODE LIST'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {view === 'heatmap' && (
          <>
            <View style={styles.matrixHeader}>
              <View style={{ width: 90 }} />
              {SECTORS.map((s) => (
                <View key={s} style={styles.matrixHeaderCell}>
                  <Text style={styles.matrixHeaderText}>{s.slice(0, 5).toUpperCase()}</Text>
                </View>
              ))}
            </View>
            <ScrollView style={{ maxHeight: 420 }} nestedScrollEnabled>
              {districts.map((d) => (
                <View key={d} style={styles.matrixRow}>
                  <View style={styles.matrixRowLabel}>
                    <Text style={styles.districtText}>{d.toUpperCase()}</Text>
                  </View>
                  {SECTORS.map((s) => {
                    const cell = cellMap[`${s}|${d}`];
                    const intensity = cell ? Math.min(1, cell.avg_score / 100) : 0;
                    const bg = cell ? `rgba(0,229,255,${0.05 + intensity * 0.55})` : 'transparent';
                    return (
                      <TouchableOpacity
                        key={s}
                        style={[styles.matrixCell, { backgroundColor: bg, borderColor: cell ? theme.colors.cyan : theme.colors.border }]}
                        disabled={!cell}
                      >
                        {cell ? (
                          <>
                            <Text style={styles.cellValue}>{cell.avg_score}</Text>
                            <Text style={styles.cellCount}>×{cell.count}</Text>
                          </>
                        ) : (
                          <Text style={styles.cellEmpty}>—</Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
            <View style={styles.legendBar}>
              <Text style={styles.legendBarLabel}>CAPABILITY INTENSITY</Text>
              <View style={styles.gradientRow}>
                {[0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map((o, i) => (
                  <View key={i} style={[styles.gradientSeg, { backgroundColor: `rgba(0,229,255,${o})` }]} />
                ))}
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={styles.legendMin}>LOW</Text>
                <Text style={styles.legendMin}>HIGH</Text>
              </View>
            </View>
          </>
        )}

        {view === 'graph' && (
          <CapabilityGraph nodes={nodes.slice(0, 18)} />
        )}

        {view === 'list' && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }} contentContainerStyle={{ gap: 8 }}>
              {['ALL', ...SECTORS].map((s) => (
                <TouchableOpacity
                  key={s}
                  testID={`sector-${s}`}
                  onPress={() => setSectorFilter(s)}
                  style={[styles.sectorChip, sectorFilter === s && styles.sectorChipActive]}
                >
                  <Text style={[styles.sectorChipText, sectorFilter === s && styles.sectorChipTextActive]}>{s.toUpperCase()}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={{ marginTop: 12 }}>
              {filteredNodes.map((n) => (
                <View key={n.id} style={styles.nodeCard} testID={`node-${n.id}`}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.nodeName}>{n.name}</Text>
                      <Text style={styles.nodeMeta}>{n.type.replace(/_/g, ' ').toUpperCase()} • {n.district.toUpperCase()}</Text>
                    </View>
                    <View style={styles.scoreBox}>
                      <Text style={styles.scoreText}>{n.capability_score}</Text>
                    </View>
                  </View>
                  <Text style={styles.nodeDesc} numberOfLines={2}>{n.description}</Text>
                  <View style={styles.tagRow}>
                    {(n.tags || []).slice(0, 4).map((t: string) => (
                      <Chip key={t} label={t} tone="steel" />
                    ))}
                    {n.export_ready ? <Chip label="EXPORT READY" tone="cyan" /> : null}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function CapabilityGraph({ nodes }: { nodes: any[] }) {
  const w = Dimensions.get('window').width - 40;
  const h = 460;
  // arrange nodes radially by sector
  const sectorGroups: Record<string, any[]> = {};
  nodes.forEach((n) => {
    sectorGroups[n.sector] = sectorGroups[n.sector] || [];
    sectorGroups[n.sector].push(n);
  });
  const sectors = Object.keys(sectorGroups);
  const cx = w / 2, cy = h / 2;
  const positioned: any[] = [];
  sectors.forEach((sec, si) => {
    const angle0 = (si / sectors.length) * Math.PI * 2;
    const r = 150;
    sectorGroups[sec].forEach((n, ni) => {
      const localAngle = angle0 + (ni - sectorGroups[sec].length / 2) * 0.15;
      positioned.push({
        ...n,
        x: cx + Math.cos(localAngle) * (r - ni * 5),
        y: cy + Math.sin(localAngle) * (r - ni * 5),
      });
    });
  });

  return (
    <View style={[styles.graphPanel, { height: h + 20 }]}>
      <Svg width={w} height={h}>
        {/* concentric rings */}
        {[60, 110, 160].map((rr) => (
          <Circle key={rr} cx={cx} cy={cy} r={rr} stroke={theme.colors.border} strokeWidth="0.5" fill="none" strokeDasharray="2,4" />
        ))}
        {/* edges to center */}
        {positioned.map((n) => (
          <Line
            key={`e-${n.id}`}
            x1={cx} y1={cy} x2={n.x} y2={n.y}
            stroke={theme.colors.cyan} strokeOpacity="0.18" strokeWidth="0.6"
          />
        ))}
        {/* center: Gujarat */}
        <Circle cx={cx} cy={cy} r="22" fill={theme.colors.bg} stroke={theme.colors.saffron} strokeWidth="1.5" />
        <SvgText
          x={cx} y={cy + 4}
          fontSize="9"
          fontWeight="bold"
          fill={theme.colors.saffron}
          textAnchor="middle"
        >GUJARAT</SvgText>
        {/* nodes */}
        {positioned.map((n) => {
          const color = n.export_ready ? theme.colors.cyan : theme.colors.steelLight;
          const size = 4 + n.capability_score / 25;
          return (
            <G key={n.id}>
              <Circle cx={n.x} cy={n.y} r={size + 4} fill={color} fillOpacity="0.12" />
              <Circle cx={n.x} cy={n.y} r={size} fill={color} />
            </G>
          );
        })}
      </Svg>
      <Text style={styles.graphCaption}>CAPABILITY NETWORK • {nodes.length} NODES • EXPORT-READY IN CYAN</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bg },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  subtitle: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.6, marginTop: 4, fontWeight: '600' },
  toggleRow: { flexDirection: 'row', marginTop: 18, marginBottom: 14, gap: 6 },
  toggleBtn: {
    flex: 1, paddingVertical: 10,
    borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center',
  },
  toggleBtnActive: { borderColor: theme.colors.cyan, backgroundColor: 'rgba(0,229,255,0.06)' },
  toggleText: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.5, fontWeight: '700' },
  toggleTextActive: { color: theme.colors.cyan },
  matrixHeader: { flexDirection: 'row', marginBottom: 4, marginTop: 6 },
  matrixHeaderCell: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRightWidth: 1, borderRightColor: theme.colors.border },
  matrixHeaderText: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.4, fontWeight: '700' },
  matrixRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  matrixRowLabel: { width: 90, justifyContent: 'center', paddingLeft: 4, paddingVertical: 8 },
  districtText: { color: theme.colors.textPrimary, fontSize: 10, letterSpacing: 1, fontWeight: '600' },
  matrixCell: {
    flex: 1, height: 50,
    borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  cellValue: { color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600' },
  cellCount: { color: theme.colors.steelLight, fontSize: 9, marginTop: 2 },
  cellEmpty: { color: theme.colors.steel, fontSize: 12 },
  legendBar: { marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.colors.border },
  legendBarLabel: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.5, fontWeight: '700' },
  gradientRow: { flexDirection: 'row', height: 8, marginVertical: 6 },
  gradientSeg: { flex: 1 },
  legendMin: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1 },
  sectorChip: {
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: 12, paddingVertical: 6, marginRight: 6,
  },
  sectorChipActive: { borderColor: theme.colors.saffron, backgroundColor: 'rgba(255,184,0,0.06)' },
  sectorChipText: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.4, fontWeight: '700' },
  sectorChipTextActive: { color: theme.colors.saffron },
  nodeCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    padding: 14, marginBottom: 10,
  },
  nodeName: { color: theme.colors.textPrimary, fontSize: 14, fontWeight: '600' },
  nodeMeta: { color: theme.colors.steelLight, fontSize: 10, letterSpacing: 1.4, marginTop: 3, fontWeight: '600' },
  scoreBox: { borderWidth: 1, borderColor: theme.colors.cyan, paddingHorizontal: 8, paddingVertical: 4 },
  scoreText: { color: theme.colors.cyan, fontSize: 14, fontWeight: '700' },
  nodeDesc: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 8, lineHeight: 17 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  graphPanel: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    padding: 8, marginTop: 4,
    alignItems: 'center',
  },
  graphCaption: { color: theme.colors.steel, fontSize: 9, letterSpacing: 1.6, marginTop: 6, fontWeight: '600' },
});
