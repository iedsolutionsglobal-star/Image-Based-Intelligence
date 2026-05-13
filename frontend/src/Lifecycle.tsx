import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from './theme';
import { STAGES } from './theme';

export function LifecycleStepper({ currentStage }: { currentStage: string }) {
  const currentIdx = STAGES.findIndex(s => s.key === currentStage);
  return (
    <View style={styles.container} testID="mou-lifecycle-stepper">
      {STAGES.map((stage, idx) => {
        const isCompleted = idx < currentIdx;
        const isActive = idx === currentIdx;
        const isFuture = idx > currentIdx;
        return (
          <View key={stage.key} style={styles.row}>
            <View style={styles.nodeCol}>
              <View
                style={[
                  styles.node,
                  isCompleted && styles.nodeCompleted,
                  isActive && styles.nodeActive,
                  isFuture && styles.nodeFuture,
                ]}
              >
                <Text style={[
                  styles.nodeNum,
                  isActive && { color: theme.colors.bg },
                  isCompleted && { color: theme.colors.textPrimary },
                ]}>{idx + 1}</Text>
              </View>
              {idx < STAGES.length - 1 ? (
                <View style={[styles.line, isCompleted ? styles.lineCompleted : styles.lineFuture]} />
              ) : null}
            </View>
            <View style={styles.labelCol}>
              <Text style={[
                styles.stageLabel,
                isActive && { color: theme.colors.cyan },
                isFuture && { color: theme.colors.steel },
              ]}>{stage.label.toUpperCase()}</Text>
              {isActive ? <Text style={styles.activeBadge}>CURRENT STAGE</Text> : null}
              {isCompleted ? <Text style={styles.doneBadge}>COMPLETED</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 8 },
  row: { flexDirection: 'row' },
  nodeCol: { width: 36, alignItems: 'center' },
  node: {
    width: 24, height: 24,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: theme.colors.steel,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.bg,
  },
  nodeCompleted: { backgroundColor: theme.colors.steel, borderColor: theme.colors.steel },
  nodeActive: { backgroundColor: theme.colors.cyan, borderColor: theme.colors.cyan },
  nodeFuture: { backgroundColor: 'transparent' },
  nodeNum: { fontSize: 11, color: theme.colors.steel, fontWeight: '700' },
  line: { width: 1, flex: 1, minHeight: 24, backgroundColor: theme.colors.steel },
  lineCompleted: { backgroundColor: theme.colors.steel },
  lineFuture: { backgroundColor: theme.colors.border },
  labelCol: { flex: 1, paddingLeft: 12, paddingBottom: 18 },
  stageLabel: { color: theme.colors.textPrimary, fontSize: 12, letterSpacing: 1.5, fontWeight: '600' },
  activeBadge: { color: theme.colors.cyan, fontSize: 10, letterSpacing: 1.2, marginTop: 4, fontWeight: '700' },
  doneBadge: { color: theme.colors.positive, fontSize: 10, letterSpacing: 1.2, marginTop: 4, fontWeight: '600' },
});
