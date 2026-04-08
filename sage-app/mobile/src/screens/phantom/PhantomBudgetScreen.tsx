/**
 * PhantomBudgetScreen — "What if" financial simulator.
 *
 * Users create a shadow budget by adjusting category sliders.
 * The engine projects future net worth at 1, 2, 5 year horizons.
 * This is the key proprietary feature — no other budgeting app does this
 * in a visual, interactive way with net-worth projection curves.
 */
import React, { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Dimensions, TextInput,
} from 'react-native'
import Animated, {
  FadeInDown, useSharedValue, useAnimatedStyle, withSpring,
} from 'react-native-reanimated'
import Slider from '@react-native-community/slider'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { LineChart } from 'react-native-chart-kit'

import { colors, spacing, typography, radius } from '../../theme'
import { GlassCard } from '../../components/ui/GlassCard'
import { Button } from '../../components/ui/Button'
import { useBudgetStore } from '../../store/useBudgetStore'
import type { CategorySlug, PhantomModification } from '../../../../shared/types'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

interface SliderState {
  slug:    CategorySlug
  label:   string
  emoji:   string
  current: number
  proposed: number
  color:   string
}

export function PhantomBudgetScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const { activeBudget, createPhantomBudget, netWorth } = useBudgetStore()
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  const baseBudget = activeBudget
  const baseNetWorth = netWorth()

  // Initialize slider state from active budget categories
  const [sliders, setSliders] = useState<SliderState[]>(() => {
    if (!baseBudget) return defaultSliders()
    return baseBudget.categories.map((cat) => ({
      slug:    cat.slug,
      label:   slugToLabel(cat.slug),
      emoji:   categoryEmoji(cat.slug),
      current: cat.limit,
      proposed: cat.limit,
      color:   colors.category[cat.slug] ?? colors.category.other,
    }))
  })

  const totalCurrent  = sliders.reduce((s, sl) => s + sl.current,  0)
  const totalProposed = sliders.reduce((s, sl) => s + sl.proposed, 0)
  const monthlyDelta  = totalCurrent - totalProposed  // positive = saving more
  const income = baseBudget?.totalIncome ?? 5000

  // Project net worth curves
  const projection = projectNetWorth(baseNetWorth, income, totalCurrent, totalProposed)

  const updateSlider = useCallback((slug: CategorySlug, value: number) => {
    setSliders((prev) =>
      prev.map((s) => s.slug === slug ? { ...s, proposed: Math.round(value) } : s)
    )
  }, [])

  const handleSave = async () => {
    if (!baseBudget || !name.trim()) return
    setSaving(true)
    try {
      const modifications: PhantomModification[] = sliders
        .filter((s) => s.current !== s.proposed)
        .map((s) => ({
          categorySlug:   s.slug,
          currentAmount:  s.current,
          proposedAmount: s.proposed,
          delta:          s.proposed - s.current,
        }))

      await createPhantomBudget({
        name:               name.trim(),
        description:        `What if scenario — ${name}`,
        baseBudgetId:       baseBudget.id,
        modifications,
        projectedSavings:   monthlyDelta * 12,
        projectedNetWorth:  projection.fiveYear,
        timeframeMonths:    60,
      })
      navigation.goBack()
    } finally {
      setSaving(false)
    }
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Phantom Budget</Text>
          <Text style={styles.headerSub}>Simulate your financial future</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Scenario name */}
        <Animated.View entering={FadeInDown.delay(50).duration(400)}>
          <GlassCard style={styles.nameCard}>
            <Text style={styles.fieldLabel}>Scenario Name</Text>
            <TextInput
              style={styles.nameInput}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Skip Netflix & eat out less"
              placeholderTextColor={colors.text.tertiary}
            />
          </GlassCard>
        </Animated.View>

        {/* Net-worth projection chart */}
        <Animated.View entering={FadeInDown.delay(150).duration(400)}>
          <GlassCard style={styles.chartCard} variant="brand">
            <Text style={styles.sectionTitle}>Net Worth Projection</Text>
            <View style={styles.projectionStats}>
              <ProjectionStat
                label="1 Year"
                current={formatK(projection.oneYear.current)}
                phantom={formatK(projection.oneYear.phantom)}
                delta={projection.oneYear.phantom - projection.oneYear.current}
              />
              <ProjectionStat
                label="2 Years"
                current={formatK(projection.twoYear.current)}
                phantom={formatK(projection.twoYear.phantom)}
                delta={projection.twoYear.phantom - projection.twoYear.current}
              />
              <ProjectionStat
                label="5 Years"
                current={formatK(projection.fiveYear)}
                phantom={formatK(projection.fiveYear + monthlyDelta * 60)}
                delta={monthlyDelta * 60}
              />
            </View>

            {/* Simplified line chart */}
            <LineChart
              data={{
                labels: ['Now', '1Y', '2Y', '3Y', '5Y'],
                datasets: [
                  {
                    data: projection.currentCurve,
                    color: () => `${colors.text.tertiary}80`,
                    strokeWidth: 2,
                  },
                  {
                    data: projection.phantomCurve,
                    color: () => colors.brand.primary,
                    strokeWidth: 3,
                  },
                ],
                legend: ['Current', 'With changes'],
              }}
              width={SCREEN_WIDTH - spacing.lg * 2 - spacing.lg * 2}
              height={140}
              chartConfig={{
                backgroundColor: 'transparent',
                backgroundGradientFrom: 'transparent',
                backgroundGradientTo: 'transparent',
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(76, 175, 125, ${opacity})`,
                labelColor: () => colors.text.tertiary,
                style: { borderRadius: radius.md },
                propsForDots: { r: '0' },
              }}
              bezier
              withHorizontalLines={false}
              withVerticalLines={false}
              style={{ marginTop: spacing.md, marginLeft: -spacing.md }}
            />
          </GlassCard>
        </Animated.View>

        {/* Monthly delta banner */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <GlassCard
            style={styles.deltaBanner}
            variant={monthlyDelta >= 0 ? 'brand' : 'danger'}
          >
            <Ionicons
              name={monthlyDelta >= 0 ? 'trending-up' : 'trending-down'}
              size={22}
              color={monthlyDelta >= 0 ? colors.brand.primary : colors.danger.default}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.deltaLabel}>Monthly Difference</Text>
              <Text style={[
                styles.deltaValue,
                { color: monthlyDelta >= 0 ? colors.brand.primary : colors.danger.default }
              ]}>
                {monthlyDelta >= 0 ? '+' : ''}{monthlyDelta.toLocaleString()} / mo
              </Text>
            </View>
            <Text style={styles.deltaSub}>vs current</Text>
          </GlassCard>
        </Animated.View>

        {/* Category sliders */}
        <Text style={[styles.sectionTitle, { marginHorizontal: spacing.xs }]}>
          Adjust Categories
        </Text>

        {sliders.map((slider, idx) => (
          <Animated.View
            key={slider.slug}
            entering={FadeInDown.delay(250 + idx * 40).duration(400)}
          >
            <GlassCard style={styles.sliderCard}>
              <View style={styles.sliderHeader}>
                <Text style={styles.sliderEmoji}>{slider.emoji}</Text>
                <Text style={styles.sliderLabel}>{slider.label}</Text>
                <Text style={[styles.sliderCurrent, { color: slider.color }]}>
                  ${slider.proposed.toLocaleString()}
                </Text>
                {slider.proposed !== slider.current && (
                  <View style={[
                    styles.sliderDeltaBadge,
                    { backgroundColor: slider.proposed < slider.current ? colors.success.surface : colors.danger.surface }
                  ]}>
                    <Text style={[
                      styles.sliderDeltaText,
                      { color: slider.proposed < slider.current ? colors.success.default : colors.danger.default }
                    ]}>
                      {slider.proposed < slider.current ? '-' : '+'}
                      ${Math.abs(slider.proposed - slider.current)}
                    </Text>
                  </View>
                )}
              </View>
              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={Math.max(slider.current * 2.5, 1000)}
                step={10}
                value={slider.proposed}
                onValueChange={(v) => updateSlider(slider.slug, v)}
                minimumTrackTintColor={slider.color}
                maximumTrackTintColor={colors.background.tertiary}
                thumbTintColor={slider.color}
              />
              <View style={styles.sliderRange}>
                <Text style={styles.sliderRangeText}>$0</Text>
                <Text style={styles.sliderRangeText}>
                  ${Math.max(slider.current * 2.5, 1000).toLocaleString()}
                </Text>
              </View>
            </GlassCard>
          </Animated.View>
        ))}

        {/* Save button */}
        <Button
          label="Save Phantom Budget"
          onPress={handleSave}
          loading={saving}
          disabled={!name.trim() || !baseBudget}
          size="lg"
          fullWidth
          style={{ marginTop: spacing.md }}
        />
      </ScrollView>
    </View>
  )
}

// ── Projection Engine ─────────────────────────────────────────────────────────

function projectNetWorth(
  base: number,
  income: number,
  currentExpenses: number,
  proposedExpenses: number,
) {
  const currentMonthlySavings  = income - currentExpenses
  const proposedMonthlySavings = income - proposedExpenses
  const growth = 1.005 // 0.5% monthly compounding (approx 6% annual)

  const compound = (monthly: number, months: number) => {
    let total = base
    for (let m = 0; m < months; m++) {
      total = total * growth + monthly
    }
    return Math.round(total)
  }

  const currentCurve  = [0, 12, 24, 36, 60].map((m) => compound(currentMonthlySavings, m))
  const phantomCurve  = [0, 12, 24, 36, 60].map((m) => compound(proposedMonthlySavings, m))

  return {
    oneYear:  { current: currentCurve[1], phantom: phantomCurve[1] },
    twoYear:  { current: currentCurve[2], phantom: phantomCurve[2] },
    fiveYear: currentCurve[4],
    currentCurve,
    phantomCurve,
  }
}

function formatK(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (Math.abs(n) >= 1_000)     return `$${(n / 1_000).toFixed(1)}K`
  return `$${n.toLocaleString()}`
}

function ProjectionStat({ label, current, phantom, delta }: {
  label: string; current: string; phantom: string; delta: number
}) {
  return (
    <View style={styles.projStat}>
      <Text style={styles.projLabel}>{label}</Text>
      <Text style={styles.projPhantom}>{phantom}</Text>
      <Text style={[
        styles.projDelta,
        { color: delta >= 0 ? colors.brand.primary : colors.danger.default }
      ]}>
        {delta >= 0 ? '+' : ''}{formatK(delta)}
      </Text>
    </View>
  )
}

function defaultSliders(): SliderState[] {
  const defaults: Array<{ slug: CategorySlug; amount: number }> = [
    { slug: 'food', amount: 600 },
    { slug: 'transport', amount: 300 },
    { slug: 'entertainment', amount: 200 },
    { slug: 'shopping', amount: 400 },
    { slug: 'subscriptions', amount: 80 },
  ]
  return defaults.map((d) => ({
    slug:    d.slug,
    label:   slugToLabel(d.slug),
    emoji:   categoryEmoji(d.slug),
    current: d.amount,
    proposed: d.amount,
    color:   colors.category[d.slug] ?? colors.category.other,
  }))
}

function slugToLabel(slug: CategorySlug): string {
  const m: Record<CategorySlug, string> = {
    food:'Food', transport:'Transport', housing:'Housing', health:'Health',
    entertainment:'Fun', shopping:'Shopping', education:'Education',
    travel:'Travel', utilities:'Utilities', savings:'Savings',
    investment:'Investing', income:'Income', subscriptions:'Subscriptions', other:'Other',
  }
  return m[slug] ?? slug
}

function categoryEmoji(slug: CategorySlug): string {
  const m: Record<CategorySlug, string> = {
    food:'🍔', transport:'🚗', housing:'🏠', health:'💊',
    entertainment:'🎬', shopping:'🛍️', education:'📚', travel:'✈️',
    utilities:'⚡', savings:'🏦', investment:'📈', income:'💵',
    subscriptions:'📱', other:'📦',
  }
  return m[slug] ?? '📦'
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen:       { flex: 1, backgroundColor: colors.background.primary },
  header:       { flexDirection: 'row', alignItems: 'center', padding: spacing.lg },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle:  { ...typography.heading.lg, color: colors.text.primary, fontFamily: 'Inter_700Bold' },
  headerSub:    { ...typography.caption, color: colors.text.secondary },
  scroll:       { padding: spacing.lg, gap: spacing.md },

  nameCard:  { padding: spacing.md },
  fieldLabel:{ ...typography.label.lg, color: colors.text.secondary, marginBottom: spacing.xs },
  nameInput: {
    ...typography.body.lg,
    color: colors.text.primary,
    borderBottomWidth: 1,
    borderColor: colors.border.default,
    paddingBottom: 8,
  },

  chartCard:  { padding: spacing.lg },
  sectionTitle: { ...typography.heading.md, color: colors.text.primary, fontFamily: 'Inter_600SemiBold' },

  projectionStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md },
  projStat: { alignItems: 'center' },
  projLabel: { ...typography.label.sm, color: colors.text.tertiary },
  projPhantom: { ...typography.heading.sm, color: colors.text.primary, fontFamily: 'Inter_600SemiBold', marginTop: 2 },
  projDelta: { ...typography.caption, fontFamily: 'Inter_500Medium', marginTop: 2 },

  deltaBanner: {
    flexDirection: 'row', alignItems: 'center',
    padding: spacing.md, gap: spacing.md,
  },
  deltaLabel: { ...typography.caption, color: colors.text.secondary },
  deltaValue: { ...typography.heading.md, fontFamily: 'Inter_700Bold' },
  deltaSub:   { ...typography.caption, color: colors.text.tertiary },

  sliderCard:   { padding: spacing.md },
  sliderHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  sliderEmoji:  { fontSize: 20 },
  sliderLabel:  { ...typography.body.md, color: colors.text.primary, flex: 1, fontFamily: 'Inter_500Medium' },
  sliderCurrent:{ ...typography.body.md, fontFamily: 'Inter_600SemiBold' },
  sliderDeltaBadge: { borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2 },
  sliderDeltaText:  { ...typography.caption, fontFamily: 'Inter_600SemiBold' },
  slider: { marginHorizontal: -spacing.xs },
  sliderRange: { flexDirection: 'row', justifyContent: 'space-between' },
  sliderRangeText: { ...typography.caption, color: colors.text.tertiary },
})
