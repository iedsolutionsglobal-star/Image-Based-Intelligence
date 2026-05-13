import React from 'react';
import { Tabs } from 'expo-router';
import { Globe, Briefcase, Cpu, BrainCircuit, User } from 'lucide-react-native';
import { theme } from '../../src/theme';
import { Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StagingBanner } from '../../src/banner';

export default function TabsLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.colors.bg }}>
        <StagingBanner />
      </SafeAreaView>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: theme.colors.bg,
            borderTopColor: theme.colors.border,
            borderTopWidth: 1,
            height: Platform.OS === 'ios' ? 84 : 64,
            paddingTop: 8,
            paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          },
          tabBarActiveTintColor: theme.colors.cyan,
          tabBarInactiveTintColor: theme.colors.steel,
          tabBarLabelStyle: {
            fontSize: 9,
            letterSpacing: 1.4,
            fontWeight: '700',
            marginTop: 2,
          },
        }}
      >
      <Tabs.Screen
        name="index"
        options={{
          title: 'COMMAND',
          tabBarIcon: ({ color }) => <Globe size={20} color={color} strokeWidth={1.5} />,
          tabBarButtonTestID: 'tab-command',
        }}
      />
      <Tabs.Screen
        name="delegations"
        options={{
          title: 'DELEGATIONS',
          tabBarIcon: ({ color }) => <Briefcase size={20} color={color} strokeWidth={1.5} />,
          tabBarButtonTestID: 'tab-delegations',
        }}
      />
      <Tabs.Screen
        name="capability"
        options={{
          title: 'CAPABILITY',
          tabBarIcon: ({ color }) => <Cpu size={20} color={color} strokeWidth={1.5} />,
          tabBarButtonTestID: 'tab-capability',
        }}
      />
      <Tabs.Screen
        name="intelligence"
        options={{
          title: 'INTELLIGENCE',
          tabBarIcon: ({ color }) => <BrainCircuit size={20} color={color} strokeWidth={1.5} />,
          tabBarButtonTestID: 'tab-intelligence',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'PROFILE',
          tabBarIcon: ({ color }) => <User size={20} color={color} strokeWidth={1.5} />,
          tabBarButtonTestID: 'tab-profile',
        }}
      />
    </Tabs>
    </View>
  );
}
