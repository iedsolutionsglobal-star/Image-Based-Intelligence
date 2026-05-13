import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Lock } from 'lucide-react-native';
import { theme } from './theme';

export function StagingBanner({ testID }: { testID?: string }) {
  return (
    <View testID={testID || 'staging-banner'} style={styles.banner}>
      <Lock size={10} color={theme.colors.saffron} strokeWidth={2} />
      <Text style={styles.text}>
        RESTRICTED • STAGING ENVIRONMENT • STRATEGIC VALIDATION
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,184,0,0.08)',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.saffron,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  text: {
    color: theme.colors.saffron,
    fontSize: 9,
    letterSpacing: 1.8,
    fontWeight: '700',
  },
});
