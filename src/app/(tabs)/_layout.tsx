import { Tabs } from 'expo-router';
import { Compass, Receipt, Ticket, User } from 'lucide-react-native';
import React from 'react';
import { Platform } from 'react-native';
import { Palette } from '@/constants/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Palette.espresso,
        tabBarInactiveTintColor: Palette.mocha,
        tabBarStyle: {
          backgroundColor: Palette.bgCard,
          borderTopColor: Palette.bgMuted,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 84 : 64,
          paddingBottom: Platform.OS === 'ios' ? 24 : 10,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarIcon: ({ color, size }) => <Compass size={size - 1} color={color} />,
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Pesanan',
          tabBarIcon: ({ color, size }) => <Receipt size={size - 1} color={color} />,
        }}
      />
      <Tabs.Screen
        name="tickets"
        options={{
          title: 'E-Ticket',
          tabBarIcon: ({ color, size }) => <Ticket size={size - 1} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, size }) => <User size={size - 1} color={color} />,
        }}
      />
    </Tabs>
  );
}
