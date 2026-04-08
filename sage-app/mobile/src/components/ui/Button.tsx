import React from 'react'
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
} from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { colors, radius, spacing, typography, shadows } from '../../theme'

interface ButtonProps {
  label: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold'
  size?: 'sm' | 'md' | 'lg'
  icon?: React.ReactNode
  loading?: boolean
  disabled?: boolean
  style?: ViewStyle
  labelStyle?: TextStyle
  fullWidth?: boolean
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity)

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  style,
  labelStyle,
  fullWidth = false,
}: ButtonProps) {
  const scale = useSharedValue(1)

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  const handlePressIn = () => {
    scale.value = withSpring(0.96, { damping: 20, stiffness: 350 })
  }

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 18, stiffness: 280 })
  }

  const containerStyle: ViewStyle[] = [
    styles.base,
    styles[`variant_${variant}`],
    styles[`size_${size}`],
    fullWidth && styles.fullWidth,
    disabled && styles.disabled,
    style as ViewStyle,
  ].filter(Boolean) as ViewStyle[]

  const textStyle: TextStyle[] = [
    styles.label,
    styles[`label_${variant}`],
    styles[`labelSize_${size}`],
    labelStyle as TextStyle,
  ].filter(Boolean) as TextStyle[]

  return (
    <AnimatedTouchable
      style={[animStyle, containerStyle]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      activeOpacity={1}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'gold' ? colors.text.inverse : colors.text.primary}
        />
      ) : (
        <>
          {icon}
          <Text style={textStyle}>{label}</Text>
        </>
      )}
    </AnimatedTouchable>
  )
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
  },
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.45 },

  // Variants
  variant_primary: {
    backgroundColor: colors.brand.primary,
    ...shadows.brand,
  },
  variant_secondary: {
    backgroundColor: colors.background.tertiary,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  variant_ghost: {
    backgroundColor: colors.brand.surface,
  },
  variant_danger: {
    backgroundColor: colors.danger.surface,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.30)',
  },
  variant_gold: {
    backgroundColor: colors.accent.gold,
    ...shadows.gold,
  },

  // Sizes
  size_sm: { paddingHorizontal: spacing.md,  paddingVertical: 8 },
  size_md: { paddingHorizontal: spacing.lg,  paddingVertical: 14 },
  size_lg: { paddingHorizontal: spacing.xl,  paddingVertical: 18 },

  // Labels
  label: {
    fontFamily: typography.fontFamily.semibold,
    textAlign: 'center',
  },
  label_primary:   { color: colors.text.inverse },
  label_secondary: { color: colors.text.primary },
  label_ghost:     { color: colors.brand.primary },
  label_danger:    { color: colors.danger.default },
  label_gold:      { color: colors.text.inverse },

  labelSize_sm: { ...typography.body.sm },
  labelSize_md: { ...typography.body.md },
  labelSize_lg: { ...typography.body.lg },
})
