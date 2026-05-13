import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { theme } from './theme';

export function Overline({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.overline, style]}>{children}</Text>;
}

export function H1({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.h1, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.h2, style]}>{children}</Text>;
}
export function H3({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.h3, style]}>{children}</Text>;
}
export function Body({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.body, style]}>{children}</Text>;
}
export function Mono({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.mono, style]}>{children}</Text>;
}

export function Panel({ children, style, testID }: { children: React.ReactNode; style?: ViewStyle; testID?: string }) {
  return <View testID={testID} style={[styles.panel, style]}>{children}</View>;
}

export function KPITile({ label, value, unit, trend, testID }: {
  label: string;
  value: string | number;
  unit?: string;
  trend?: { dir: 'up' | 'down' | 'flat'; text: string; color?: string };
  testID?: string;
}) {
  const trendColor = trend?.color || (trend?.dir === 'up' ? theme.colors.cyan : trend?.dir === 'down' ? theme.colors.critical : theme.colors.steel);
  return (
    <View style={styles.kpi} testID={testID}>
      <Text style={styles.kpiLabel}>{label.toUpperCase()}</Text>
      <View style={styles.kpiValueRow}>
        <Text style={styles.kpiValue}>{value}</Text>
        {unit ? <Text style={styles.kpiUnit}>{unit}</Text> : null}
      </View>
      {trend ? (
        <Text style={[styles.kpiTrend, { color: trendColor }]}>{trend.text}</Text>
      ) : null}
    </View>
  );
}

export function Chip({ label, tone = 'steel', style, testID }: { label: string; tone?: 'steel' | 'cyan' | 'saffron' | 'positive' | 'warning' | 'critical'; style?: ViewStyle; testID?: string }) {
  const colorMap: any = {
    steel: theme.colors.steelLight,
    cyan: theme.colors.cyan,
    saffron: theme.colors.saffron,
    positive: theme.colors.positive,
    warning: theme.colors.warning,
    critical: theme.colors.critical,
  };
  const c = colorMap[tone];
  return (
    <View testID={testID} style={[styles.chip, { borderColor: c }, style]}>
      <Text style={[styles.chipText, { color: c }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  overline: {
    fontSize: 11,
    color: theme.colors.textMuted,
    letterSpacing: 2.4,
    fontWeight: '600',
  },
  h1: { fontSize: 32, color: theme.colors.textPrimary, fontWeight: '300', letterSpacing: -0.5 },
  h2: { fontSize: 22, color: theme.colors.textPrimary, fontWeight: '400', letterSpacing: -0.3 },
  h3: { fontSize: 16, color: theme.colors.textPrimary, fontWeight: '600' },
  body: { fontSize: 14, color: theme.colors.textSecondary, lineHeight: 20 },
  mono: { fontSize: 12, color: theme.colors.textSecondary, fontVariant: ['tabular-nums'] },
  panel: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
  },
  kpi: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    minHeight: 90,
  },
  kpiLabel: {
    color: theme.colors.textMuted,
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: '600',
  },
  kpiValueRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 8 },
  kpiValue: { color: theme.colors.textPrimary, fontSize: 26, fontWeight: '300', letterSpacing: -0.5 },
  kpiUnit: { color: theme.colors.textSecondary, fontSize: 12, marginLeft: 4 },
  kpiTrend: { marginTop: 6, fontSize: 11, fontWeight: '600', letterSpacing: 0.5 },
  chip: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
    borderRadius: 2,
  },
  chipText: { fontSize: 10, letterSpacing: 1.4, fontWeight: '700' },
  divider: { height: 1, backgroundColor: theme.colors.border },
});
