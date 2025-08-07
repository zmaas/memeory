import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Platform } from 'react-native';
import { ThemeProvider, useTheme } from '../src/theme';

// Wrap Tabs to consume theme for consistent Material styling and status bar control
function ThemedTabs() {
  const { colors } = useTheme();

  return (
    <>
      {/* StatusBar: ensure Android status icons have contrast with edge-to-edge */}
      <StatusBar style="dark" backgroundColor={Platform.OS === 'android' ? '#FFFFFF' : undefined} translucent />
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
          name="index"
          options={{
            title: 'Gallery',
            tabBarIcon: ({ color, size }) => <Ionicons name="images" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="search"
          options={{
            title: 'Search',
            tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size} color={color} />,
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
