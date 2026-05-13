import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/auth';
import { isStagingVerified } from '../src/staging';
import { theme } from '../src/theme';
import Svg, { Circle, Line } from 'react-native-svg';

export default function Index() {
  const { user, loading } = useAuth();
  const [stagingChecked, setStagingChecked] = useState(false);
  const [stagingOk, setStagingOk] = useState(false);

  useEffect(() => {
    isStagingVerified().then((v) => {
      setStagingOk(v);
      setStagingChecked(true);
    });
  }, []);

  if (loading || !stagingChecked) {
    return (
      <View style={styles.container}>
        <Svg width={120} height={120} viewBox="0 0 120 120">
          <Circle cx="60" cy="60" r="55" stroke={theme.colors.border} strokeWidth="1" fill="none" />
          <Circle cx="60" cy="60" r="35" stroke={theme.colors.cyan} strokeWidth="1" strokeOpacity="0.5" fill="none" />
          <Line x1="60" y1="5" x2="60" y2="115" stroke={theme.colors.border} strokeWidth="0.5" />
          <Line x1="5" y1="60" x2="115" y2="60" stroke={theme.colors.border} strokeWidth="0.5" />
          <Circle cx="60" cy="60" r="3" fill={theme.colors.saffron} />
        </Svg>
        <Text style={styles.brand}>NXLP GRID</Text>
        <Text style={styles.tag}>From Delegations to Delivery</Text>
        <ActivityIndicator color={theme.colors.cyan} style={{ marginTop: 24 }} />
      </View>
    );
  }

  if (!stagingOk) return <Redirect href="/staging" />;
  if (!user) return <Redirect href="/login" />;
  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    color: theme.colors.textPrimary,
    fontSize: 28,
    letterSpacing: 6,
    fontWeight: '300',
    marginTop: 32,
  },
  tag: {
    color: theme.colors.cyan,
    fontSize: 12,
    letterSpacing: 3,
    marginTop: 8,
    fontStyle: 'italic',
  },
});
