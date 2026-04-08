import React from 'react'
import { StyleSheet, View, ViewStyle } from 'react-native'
import { BlurView } from 'expo-blur'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { colors, radius, shadows } from '../../theme'

interface GlassCardProps {
  children: React.ReactNode
  style?: ViewStyle
  intensity?: number
  variant?: 'default' | 'brand' | 'gold' | 'danger'
  pressable?: boolean
  onPress?: () => void
}

export function GlassCard({
  children,
  style,
  intensity = 20,
  variant = 'default',
  pressable = false,
  onPress,
}: GlassCardProps) {
  const scale = useSharedValue(1)
  const opacity = useSharedValue(1)

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }))

  const handlePressIn = () => {
    if (!pressable) return
    scale.value = withSpring(0.97, { damping: 20, stiffness: 300 })
    opacity.value = withTiming(0.92, { duration: 100 })
  }

  const handlePressOut = () => {
    if (!pressable) return
    scale.value = withSpring(1, { damping: 18, stiffness: 250 })
    opacity.value = withTiming(1, { duration: 150 })
    onPress?.()
  }

  const borderColor = {
    default: colors.border.glass,
    brand:   colors.border.brand,
    gold:    'rgba(244, 185, 66, 0.28)',
    danger:  'rgba(239, 68, 68, 0.28)',
  }[variant]

  const shadow = variant === 'brand'
    ? shadows.brand
    : variant === 'gold'
    ? shadows.gold
    : shadows.md

  return (
    <Animated.View
      style={[styles.container, shadow, animatedStyle, style]}
      onTouchStart={handlePressIn}
      onTouchEnd={handlePressOut}
    >
      <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[styles.border, { borderColor }]} />
      <View style={styles.content}>{children}</View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.background.glass,
  },
  border: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  content: {
    position: 'relative',
    zIndex: 1,
  },
})
