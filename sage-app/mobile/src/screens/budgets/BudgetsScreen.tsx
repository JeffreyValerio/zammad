import React, { useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { colors, spacing, typography, radius } from '../../theme'
import { GlassCard } from '../../components/ui/GlassCard'
import { useBudgetStore } from '../../store/useBudgetStore'
import { useStealthMode } from '../../hooks/useStealthMode'
import type { CategorySlug } from '../../../../shared/types'

const CAT_META: Record<CategorySlug, { emoji: string; label: string }> = {
  food:          { emoji: '🍔', label: 'Food' },
  transport:     { emoji: '🚗', label: 'Transport' },
  housing:       { emoji: '🏠', label: 'Housing' },
  health:        { emoji: '💊', label: 'Health' },
  entertainment: { emoji: '🎬', label: 'Fun' },
  shopping:      { emoji: '🛍️', label: 'Shopping' },
  education:     { emoji: '📚', label: 'Education' },
  travel:        { emoji: '✈️', label: 'Travel' },
  utilities:     { emoji: '⚡', label: 'Utilities' },
  savings:       { emoji: '🏦', label: 'Savings' },
  investment:    { emoji: '📈', label: 'Investing' },
  income:        { emoji: '💵', label: 'Income' },
  subscriptions: { emoji: '📱', label: 'Subscriptions' },
  other:         { emoji: '📦', label: 'Other' },
}

export function BudgetsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const { blurValue } = useStealthMode()
  const { activeBudget, fetchActiveBudget, spentByCategory } = useBudgetStore()

  useEffect(() => { fetchActiveBudget() }, [])

  const spent = spentByCategory()
  const income  = activeBudget?.totalIncome   ?? 0
  const expenses = activeBudget?.totalExpenses ?? 0
  const savings  = income - expenses
  const savingsRate = income > 0 ? (savings / income) * 100 : 0

  const categories = activeBudget?.categories ?? []

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Budgets</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('CreateBudget')}>
          <Ionicons name="add" size={22} color={colors.text.inverse} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Month summary */}
        <Animated.View entering={FadeInDown.delay(50).duration(400)}>
          <GlassCard style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <SummaryPill
                label="Income"
                value={blurValue(`$${income.toLocaleString()}`, '$••,•••')}
                color={colors.brand.primary}
                icon="arrow-down-circle"
              />
              <SummaryPill
                label="Expenses"
                value={blurValue(`$${expenses.toLocaleString()}`, '$••,•••')}
                color={colors.danger.default}
                icon="arrow-up-circle"
              />
              <SummaryPill
                label="Saved"
                value={blurValue(`${savingsRate.toFixed(0)}%`, '••%')}
                color={colors.accent.gold}
                icon="trending-up"
              />
            </View>

            {/* Overall progress bar */}
            <View style={styles.overallBar}>
              <View style={styles.barTrack}>
                <View style={[
                  styles.barFill,
                  {
                    width: `${Math.min((expenses / Math.max(income, 1)) * 100, 100)}%`,
                    backgroundColor: expenses > income ? colors.danger.default : colors.brand.primary,
                  }
                ]} />
              </View>
              <Text style={styles.barLabel}>
                {blurValue(`$${expenses.toLocaleString()}`, '•,•••')} of {blurValue(`$${income.toLocaleString()}`, '•,•••')}
              </Text>
            </View>
          </GlassCard>
        </Animated.View>

        {/* Category budgets */}
        <Text style={styles.sectionTitle}>Categories</Text>

        {categories.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>📊</Text>
            <Text style={styles.emptyTitle}>No budget set yet</Text>
            <Text style={styles.emptyBody}>Tap + to create your first monthly budget.</Text>
          </GlassCard>
        ) : (
          categories.map((cat, i) => {
            const catSpent = spent[cat.slug] ?? 0
            const pct = cat.limit > 0 ? Math.min((catSpent / cat.limit) * 100, 100) : 0
            const isOver = catSpent > cat.limit
            const catColor = (colors.category as any)[cat.slug] ?? colors.category.other
            const meta = CAT_META[cat.slug] ?? { emoji: '📦', label: cat.slug }

            return (
              <Animated.View key={cat.slug} entering={FadeInDown.delay(100 + i * 40).duration(400)}>
                <GlassCard style={styles.catCard}>
                  <View style={styles.catHeader}>
                    <View style={[styles.catIcon, { backgroundColor: `${catColor}20` }]}>
                      <Text style={styles.catEmoji}>{meta.emoji}</Text>
                    </View>
                    <View style={styles.catMeta}>
                      <Text style={styles.catLabel}>{meta.label}</Text>
                      <Text style={[styles.catStatus, { color: isOver ? colors.danger.default : colors.text.tertiary }]}>
                        {isOver ? 'Over budget' : `${(100 - pct).toFixed(0)}% remaining`}
                      </Text>
                    </View>
                    <View style={styles.catAmounts}>
                      <Text style={[styles.catSpent, { color: isOver ? colors.danger.default : colors.text.primary }]}>
                        {blurValue(`$${catSpent.toLocaleString()}`, '•••')}
                      </Text>
                      <Text style={styles.catLimit}>
                        / {blurValue(`$${cat.limit.toLocaleString()}`, '•••')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.catBarTrack}>
                    <Animated.View style={[
                      styles.catBarFill,
                      {
                        width: `${pct}%`,
                        backgroundColor: isOver
                          ? colors.danger.default
                          : pct > 80 ? colors.warning.default : catColor,
                      }
                    ]} />
                  </View>
                </GlassCard>
              </Animated.View>
            )
          })
        )}

        {/* Phantom Budget shortcut */}
        <Animated.View entering={FadeInDown.delay(400).duration(400)}>
          <TouchableOpacity onPress={() => navigation.navigate('PhantomBudget')}>
            <GlassCard style={styles.phantomShortcut} variant="gold">
              <Ionicons name="git-branch-outline" size={20} color={colors.accent.gold} />
              <View style={{ flex: 1 }}>
                <Text style={styles.phantomTitle}>Try a Phantom Budget</Text>
                <Text style={styles.phantomSub}>Simulate "what if I spent less on X?"</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.accent.gold} />
            </GlassCard>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  )
}

function SummaryPill({ label, value, color, icon }: {
  label: string; value: string; color: string; icon: any
}) {
  return (
    <View style={styles.summaryPill}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: colors.background.primary },
  header:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg },
  title:   { ...typography.heading.xl, color: colors.text.primary, fontFamily: 'Inter_700Bold' },
  addBtn:  { width: 36, height: 36, borderRadius: radius.full, backgroundColor: colors.brand.primary, alignItems: 'center', justifyContent: 'center' },
  scroll:  { padding: spacing.lg, gap: spacing.md },
  sectionTitle: { ...typography.heading.md, color: colors.text.primary, fontFamily: 'Inter_600SemiBold' },

  summaryCard: { padding: spacing.lg, gap: spacing.md },
  summaryRow:  { flexDirection: 'row', justifyContent: 'space-around' },
  summaryPill: { alignItems: 'center', gap: 4 },
  summaryValue: { ...typography.heading.sm, color: colors.text.primary, fontFamily: 'Inter_700Bold' },
  summaryLabel: { ...typography.caption, color: colors.text.tertiary },

  overallBar: { gap: spacing.xs },
  barTrack:   { height: 6, backgroundColor: colors.background.tertiary, borderRadius: 3, overflow: 'hidden' },
  barFill:    { height: '100%', borderRadius: 3 },
  barLabel:   { ...typography.caption, color: colors.text.tertiary, textAlign: 'right' },

  catCard:   { padding: spacing.md, gap: spacing.sm },
  catHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  catIcon:   { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  catEmoji:  { fontSize: 20 },
  catMeta:   { flex: 1 },
  catLabel:  { ...typography.body.md, color: colors.text.primary, fontFamily: 'Inter_500Medium' },
  catStatus: { ...typography.caption, marginTop: 2 },
  catAmounts:{ alignItems: 'flex-end' },
  catSpent:  { ...typography.body.md, fontFamily: 'Inter_600SemiBold' },
  catLimit:  { ...typography.caption, color: colors.text.tertiary },
  catBarTrack: { height: 4, backgroundColor: colors.background.tertiary, borderRadius: 2, overflow: 'hidden' },
  catBarFill:  { height: '100%', borderRadius: 2 },

  emptyCard:  { padding: spacing.xl, alignItems: 'center', gap: spacing.sm },
  emptyEmoji: { fontSize: 40 },
  emptyTitle: { ...typography.heading.md, color: colors.text.primary, fontFamily: 'Inter_600SemiBold' },
  emptyBody:  { ...typography.body.sm, color: colors.text.secondary, textAlign: 'center' },

  phantomShortcut: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md },
  phantomTitle: { ...typography.body.md, color: colors.text.primary, fontFamily: 'Inter_600SemiBold' },
  phantomSub:   { ...typography.body.sm, color: colors.text.secondary, marginTop: 2 },
})
