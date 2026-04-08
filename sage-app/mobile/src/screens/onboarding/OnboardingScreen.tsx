/**
 * OnboardingScreen — 4-step onboarding.
 * Steps: Welcome → Connect Bank → Email Sync → Financial DNA quiz
 * Minimal, full-screen cards with gesture-swipe navigation.
 */
import React, { useState, useRef } from 'react'
import {
  View, Text, StyleSheet, Dimensions,
  FlatList, TouchableOpacity, ViewToken,
} from 'react-native'
import Animated, {
  useSharedValue, useAnimatedStyle,
  interpolate, Extrapolation,
  FadeInUp, FadeOutDown,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'

import { colors, spacing, typography, radius } from '../../theme'
import { Button } from '../../components/ui/Button'
import { palette } from '../../theme'

const { width: W, height: H } = Dimensions.get('window')

interface Step {
  id:          string
  emoji:       string
  title:       string
  subtitle:    string
  description: string
  gradient:    [string, string]
  cta:         string
}

const STEPS: Step[] = [
  {
    id:          'welcome',
    emoji:       '🌿',
    title:       'Meet Sage',
    subtitle:    'Financial wisdom, simplified',
    description: 'Track spending, build budgets, and discover what your money does — beautifully.',
    gradient:    [palette.navy[900], palette.navy[800]],
    cta:         'Get started',
  },
  {
    id:          'bank',
    emoji:       '🏦',
    title:       'Connect Your Bank',
    subtitle:    'Automatic transaction sync',
    description: 'Securely link your accounts. Sage reads your transactions automatically — no manual entry.',
    gradient:    [palette.navy[900], '#0A1F15'],
    cta:         'Connect bank',
  },
  {
    id:          'email',
    emoji:       '📧',
    title:       'Smart Receipts',
    subtitle:    'Emails become transactions',
    description: 'Forward or grant access to your inbox. Sage reads receipts and creates transactions automatically.',
    gradient:    [palette.navy[900], '#1A1508'],
    cta:         'Set up email',
  },
  {
    id:          'dna',
    emoji:       '🧬',
    title:       'Your Financial DNA',
    subtitle:    'Know your money personality',
    description: 'Answer 5 quick questions to reveal your spending archetype and get personalized guidance.',
    gradient:    [palette.navy[900], '#100A1F'],
    cta:         'Discover my DNA',
  },
]

export function OnboardingScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const [activeIndex, setActiveIndex] = useState(0)
  const flatListRef = useRef<FlatList>(null)

  const scrollX = useSharedValue(0)

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems[0]) {
      setActiveIndex(viewableItems[0].index ?? 0)
    }
  }).current

  const goNext = () => {
    if (activeIndex < STEPS.length - 1) {
      flatListRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true })
    } else {
      handleFinish()
    }
  }

  const handleSkip = () => navigation.replace('App')
  const handleFinish = () => navigation.replace('App')

  return (
    <View style={styles.screen}>
      <FlatList
        ref={flatListRef}
        data={STEPS}
        keyExtractor={(s) => s.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => { scrollX.value = e.nativeEvent.contentOffset.x }}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        renderItem={({ item, index }) => (
          <StepSlide step={item} index={index} scrollX={scrollX} />
        )}
      />

      {/* Bottom controls */}
      <View style={[styles.controls, { paddingBottom: insets.bottom + spacing.lg }]}>
        {/* Dots */}
        <View style={styles.dots}>
          {STEPS.map((_, i) => (
            <DotIndicator key={i} index={i} activeIndex={activeIndex} scrollX={scrollX} />
          ))}
        </View>

        <Button
          label={STEPS[activeIndex].cta}
          onPress={goNext}
          size="lg"
          fullWidth
        />

        {activeIndex < STEPS.length - 1 && (
          <TouchableOpacity onPress={handleSkip} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip for now</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

function StepSlide({ step, index, scrollX }: { step: Step; index: number; scrollX: Animated.SharedValue<number> }) {
  const animStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * W, index * W, (index + 1) * W]
    const opacity = interpolate(scrollX.value, inputRange, [0.3, 1, 0.3], Extrapolation.CLAMP)
    const translateY = interpolate(scrollX.value, inputRange, [30, 0, 30], Extrapolation.CLAMP)
    return { opacity, transform: [{ translateY }] }
  })

  return (
    <LinearGradient colors={step.gradient} style={styles.slide}>
      <Animated.View style={[styles.slideContent, animStyle]}>
        <Text style={styles.emoji}>{step.emoji}</Text>
        <Text style={styles.title}>{step.title}</Text>
        <Text style={styles.subtitle}>{step.subtitle}</Text>
        <View style={styles.divider} />
        <Text style={styles.description}>{step.description}</Text>
      </Animated.View>
    </LinearGradient>
  )
}

function DotIndicator({ index, activeIndex, scrollX }: {
  index: number; activeIndex: number; scrollX: Animated.SharedValue<number>
}) {
  const animStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * W, index * W, (index + 1) * W]
    const width = interpolate(scrollX.value, inputRange, [8, 24, 8], Extrapolation.CLAMP)
    const opacity = interpolate(scrollX.value, inputRange, [0.4, 1, 0.4], Extrapolation.CLAMP)
    return { width, opacity }
  })

  return (
    <Animated.View style={[styles.dot, animStyle, index === activeIndex && styles.dotActive]} />
  )
}

const styles = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: colors.background.primary },
  slide:   { width: W, flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  slideContent: { alignItems: 'center', maxWidth: 320 },
  emoji:   { fontSize: 72, marginBottom: spacing.xl },
  title:   { ...typography.display.md, color: colors.text.primary, fontFamily: 'Inter_700Bold', textAlign: 'center', marginBottom: spacing.sm },
  subtitle:{ ...typography.heading.md, color: colors.brand.primary, textAlign: 'center', marginBottom: spacing.lg },
  divider: { width: 40, height: 2, backgroundColor: colors.border.brand, borderRadius: 1, marginBottom: spacing.lg },
  description: { ...typography.body.lg, color: colors.text.secondary, textAlign: 'center', lineHeight: 26 },

  controls: { paddingHorizontal: spacing.lg, gap: spacing.md, backgroundColor: colors.background.primary },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  dot: {
    height: 8, borderRadius: 4,
    backgroundColor: colors.brand.primary,
  },
  dotActive: {},
  skipBtn: { alignItems: 'center', paddingVertical: spacing.xs },
  skipText: { ...typography.body.sm, color: colors.text.tertiary },
})
