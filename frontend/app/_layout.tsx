import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/auth';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { theme } from '../src/theme';
import { View } from 'react-native';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.colors.bg },
              animation: 'fade',
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="staging" />
            <Stack.Screen name="login" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="delegation/[id]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="admin/invites" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="admin/users" options={{ animation: 'slide_from_right' }} />
          </Stack>
        </View>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
