import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { BlurView } from 'expo-blur'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors, radius, spacing, typography } from '../theme'
import { DashboardScreen }   from '../screens/dashboard/DashboardScreen'
import { TransactionsScreen } from '../screens/transactions/TransactionsScreen'
import { BudgetsScreen }     from '../screens/budgets/BudgetsScreen'
import { InsightsScreen }    from '../screens/insights/InsightsScreen'
import { SettingsScreen }    from '../screens/settings/SettingsScreen'

const Tab = createBottomTabNavigator()

type IconName = React.ComponentProps<typeof Ionicons>['name']

const TABS: Array<{
  name:    string
  label:   string
  icon:    IconName
  activeIcon: IconName
  screen: React.ComponentType<any>
}> = [
  { name: 'Dashboard',    label: 'Home',         icon: 'home-outline',          activeIcon: 'home',          screen: DashboardScreen },
  { name: 'Transactions', label: 'Moves',         icon: 'swap-horizontal-outline', activeIcon: 'swap-horizontal', screen: TransactionsScreen },
  { name: 'Budgets',      label: 'Budgets',       icon: 'wallet-outline',        activeIcon: 'wallet',        screen: BudgetsScreen },
  { name: 'Insights',     label: 'Insights',      icon: 'analytics-outline',     activeIcon: 'analytics',     screen: InsightsScreen },
  { name: 'Settings',     label: 'You',           icon: 'person-outline',        activeIcon: 'person',        screen: SettingsScreen },
]

export function TabNavigator() {
  const insets = useSafeAreaInsets()

  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} insets={insets} />}
    >
      {TABS.map((tab) => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.screen}
          options={{ tabBarLabel: tab.label } as any}
        />
      ))}
    </Tab.Navigator>
  )
}

function CustomTabBar({ state, descriptors, navigation, insets }: any) {
  return (
    <View style={[styles.container, { paddingBottom: insets.bottom || 16 }]}>
      <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={styles.border} />

      <View style={styles.tabs}>
        {state.routes.map((route: any, index: number) => {
          const tab = TABS[index]
          const isFocused = state.index === index

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name)
            }
          }

          // Center "add" button for Transactions
          const isCenter = index === 2

          return (
            <TouchableOpacity
              key={route.key}
              style={[styles.tab, isCenter && styles.tabCenter]}
              onPress={onPress}
              activeOpacity={0.7}
            >
              {isCenter ? (
                <View style={styles.centerButton}>
                  <Ionicons name="add" size={28} color={colors.text.inverse} />
                </View>
              ) : (
                <>
                  <Ionicons
                    name={isFocused ? tab.activeIcon : tab.icon}
                    size={22}
                    color={isFocused ? colors.brand.primary : colors.text.tertiary}
                  />
                  <Text style={[
                    styles.label,
                    { color: isFocused ? colors.brand.primary : colors.text.tertiary }
                  ]}>
                    {tab.label}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: colors.background.glass,
    overflow: 'hidden',
  },
  border: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 1,
    backgroundColor: colors.border.glass,
  },
  tabs: {
    flexDirection: 'row',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: spacing.xs,
  },
  tabCenter: {
    justifyContent: 'center',
  },
  centerButton: {
    width: 52, height: 52,
    borderRadius: radius.full,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -12,
    shadowColor: colors.brand.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  label: {
    ...typography.caption,
    fontFamily: 'Inter_500Medium',
  },
})
