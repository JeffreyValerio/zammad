import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createStackNavigator } from '@react-navigation/stack'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { StyleSheet } from 'react-native'

import { TabNavigator }         from './TabNavigator'
import { OnboardingScreen }     from '../screens/onboarding/OnboardingScreen'
import { PhantomBudgetScreen }  from '../screens/phantom/PhantomBudgetScreen'

const Stack = createStackNavigator()

export function AppNavigator() {
  const isOnboarded = false // In production: check AsyncStorage / auth state

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {!isOnboarded && (
              <Stack.Screen name="Onboarding" component={OnboardingScreen} />
            )}
            <Stack.Screen name="App" component={TabNavigator} />
            <Stack.Screen
              name="PhantomBudget"
              component={PhantomBudgetScreen}
              options={{ presentation: 'modal' }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
})
