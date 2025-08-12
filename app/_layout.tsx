import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ThemeProvider, useTheme } from '../src/theme';

// Wrap Tabs to consume theme for consistent Material styling and status bar control
function ThemedTabs() {
  const { colors, scheme } = useTheme();
  const statusBarStyle = scheme === 'dark' ? 'light' : 'dark';

  return (
    <>
      {/* StatusBar: ensure icons have contrast with edge-to-edge; translucent lets content draw under it */}
      <StatusBar style={statusBarStyle as any} translucent />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.onSurfaceVariant,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.outline,
          },
          headerStyle: {
            backgroundColor: colors.surface,
          },
          headerTitleStyle: {
            color: colors.onSurface,
          },
          headerTintColor: colors.primary,
        }}
      >
        <Tabs.Screen
          name="search"
          options={{
            title: 'Search',
            tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="index"
          options={{
            title: 'Gallery',
            tabBarIcon: ({ color, size }) => <Ionicons name="images" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ color, size }) => <Ionicons name="settings" size={size} color={color} />,
          }}
        />
      </Tabs>
    </>
  );
}

export default function TabLayout() {
  return (
    <ThemeProvider>
      <ThemedTabs />
    </ThemeProvider>
  );
}
