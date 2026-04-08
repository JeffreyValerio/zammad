/**
 * DashboardScreen — Main home screen of Sage.
 *
 * Layout (scrollable):
 *   [Balance Hero] — Total balance with stealth mode toggle
 *   [Month Progress] — Income vs expenses ring + summary
 *   [Quick Insights] — Top 1-2 AI-generated insight cards
 *   [Recent Transactions] — Last 5, swipeable to categorize
 *   [Budget Health] — Per-category progress bars
 */
import React, { useEffect, useCallback } from 'react'
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
} from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  FadeInDown,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import { colors, spacing, typography, radius } from '../../theme'
import { GlassCard } from '../../components/ui/GlassCard'
import { SpendingRing } from '../../components/charts/SpendingRing'
import { useBudgetStore } from '../../store/useBudgetStore'
import { useStealthMode } from '../../hooks/useStealthMode'
import type { CategorySlug } from '../../../../shared/types'

export function DashboardScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const { isStealthActive, toggleStealth, blurValue } = useStealthMode()

  const {
    activeBudget,
    transactions,
    insights,
    bankAccounts,
    isLoading,
    fetchActiveBudget,
    fetchTransactions,
    fetchInsights,
    spentByCategory,
    netWorth,
  } = useBudgetStore()

  const headerOpacity = useSharedValue(0)

  useEffect(() => {
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500 }))
    fetchActiveBudget()
    fetchTransactions()
    fetchInsights()
  }, [])

  const onRefresh = useCallback(async () => {
    await Promise.all([fetchActiveBudget(), fetchTransactions(), fetchInsights()])
  }, [])

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
  }))

  const spent = spentByCategory()
  const totalIncome   = activeBudget?.totalIncome   ?? 0
  const totalExpenses = activeBudget?.totalExpenses  ?? 0
  const savingsRate   = totalIncome > 0
    ? Math.max(0, ((totalIncome - totalExpenses) / totalIncome) * 100)
    : 0

  const ringSegments = Object.entries(spent)
    .filter(([, v]) => v > 0)
    .map(([slug]) => ({
      slug:  slug as CategorySlug,
      label: slugToLabel(slug as CategorySlug),
      value: spent[slug as CategorySlug],
      color: colors.category[slug as CategorySlug] ?? colors.category.other,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6)

  const recentTxs = transactions.slice(0, 5)
  const totalBalance = netWorth()

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* ─── Header ─────────────────────────────────────────────────────── */}
      <Animated.View style={[styles.header, headerStyle]}>
        <View>
          <Text style={styles.greeting}>Good {timeOfDay()}</Text>
          <Text style={styles.appName}>Sage</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={toggleStealth}
            accessibilityLabel="Toggle stealth mode"
          >
            <Ionicons
              name={isStealthActive ? 'eye-off' : 'eye'}
              size={22}
              color={isStealthActive ? colors.brand.primary : colors.text.secondary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.text.secondary} />
            {insights.filter(i => !i.dismissedAt).length > 0 && (
              <View style={styles.badge} />
            )}
          </TouchableOpacity>
        </View>
      </Animated.View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={onRefresh}
            tintColor={colors.brand.primary}
          />
        }
      >
        {/* ─── Balance Hero ─────────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(50).duration(500)}>
          <GlassCard style={styles.heroCard} variant="brand">
            <Text style={styles.balanceLabel}>Net Worth</Text>
            <Text style={styles.balanceAmount}>
              {blurValue(`$${totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, '$ ••,•••.••')}
            </Text>

            <View style={styles.heroStats}>
              <View style={styles.heroStat}>
                <View style={styles.heroStatIcon}>
                  <Ionicons name="arrow-down-circle" size={16} color={colors.brand.primary} />
                </View>
                <Text style={styles.heroStatLabel}>Income</Text>
                <Text style={styles.heroStatValue}>
                  {blurValue(`$${totalIncome.toLocaleString()}`, '$ ••,•••')}
                </Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroStat}>
                <View style={[styles.heroStatIcon, { backgroundColor: colors.danger.surface }]}>
                  <Ionicons name="arrow-up-circle" size={16} color={colors.danger.default} />
                </View>
                <Text style={styles.heroStatLabel}>Expenses</Text>
                <Text style={[styles.heroStatValue, { color: colors.danger.default }]}>
                  {blurValue(`$${totalExpenses.toLocaleString()}`, '$ ••,•••')}
                </Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroStat}>
                <View style={[styles.heroStatIcon, { backgroundColor: colors.accent.goldSurface }]}>
                  <Ionicons name="trending-up" size={16} color={colors.accent.gold} />
                </View>
                <Text style={styles.heroStatLabel}>Savings</Text>
                <Text style={[styles.heroStatValue, { color: colors.accent.gold }]}>
                  {blurValue(`${savingsRate.toFixed(1)}%`, '••%')}
                </Text>
              </View>
            </View>
          </GlassCard>
        </Animated.View>

        {/* ─── Spending Ring ────────────────────────────────────────────── */}
        {ringSegments.length > 0 && (
          <Animated.View entering={FadeInDown.delay(150).duration(500)}>
            <GlassCard style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>This Month</Text>
              <View style={styles.ringContainer}>
                <SpendingRing
                  segments={ringSegments}
                  totalLabel="Spent"
                  totalValue={blurValue(`$${totalExpenses.toLocaleString()}`, '••,•••')}
                  size={200}
                />
                <View style={styles.ringLegend}>
                  {ringSegments.map((seg) => (
                    <View key={seg.slug} style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
                      <Text style={styles.legendLabel}>{seg.label}</Text>
                      <Text style={styles.legendValue}>
                        {blurValue(`$${spent[seg.slug].toLocaleString()}`, '•••')}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </GlassCard>
          </Animated.View>
        )}

        {/* ─── Insights ─────────────────────────────────────────────────── */}
        {insights.filter(i => !i.dismissedAt).slice(0, 2).map((insight, idx) => (
          <Animated.View
            key={insight.id}
            entering={FadeInDown.delay(250 + idx * 80).duration(500)}
          >
            <GlassCard
              style={styles.insightCard}
              variant={insight.type === 'warning' ? 'danger' : 'brand'}
              pressable
              onPress={() => insight.actionRoute && navigation.navigate(insight.actionRoute)}
            >
              <View style={styles.insightHeader}>
                <Ionicons
                  name={insightIcon(insight.type)}
                  size={18}
                  color={insight.type === 'warning' ? colors.danger.default : colors.brand.primary}
                />
                <Text style={styles.insightType}>{insight.type.toUpperCase()}</Text>
              </View>
              <Text style={styles.insightTitle}>{insight.title}</Text>
              <Text style={styles.insightBody}>{insight.body}</Text>
              {insight.actionLabel && (
                <Text style={styles.insightAction}>{insight.actionLabel} →</Text>
              )}
            </GlassCard>
          </Animated.View>
        ))}

        {/* ─── Recent Transactions ──────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(350).duration(500)}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Transactions')}>
              <Text style={styles.sectionAction}>See all</Text>
            </TouchableOpacity>
          </View>

          <GlassCard style={styles.sectionCard}>
            {recentTxs.length === 0 ? (
              <Text style={styles.emptyText}>No transactions yet. Add your first one.</Text>
            ) : (
              recentTxs.map((tx, i) => (
                <View key={tx.id}>
                  <View style={styles.txRow}>
                    <View style={[styles.txIcon, { backgroundColor: `${colors.category[tx.category] ?? colors.category.other}22` }]}>
                      <Text style={styles.txEmoji}>{categoryEmoji(tx.category)}</Text>
                    </View>
                    <View style={styles.txMeta}>
                      <Text style={styles.txMerchant} numberOfLines={1}>{tx.merchant}</Text>
                      <Text style={styles.txDate}>{formatDate(tx.date)}</Text>
                    </View>
                    <Text style={[
                      styles.txAmount,
                      { color: tx.type === 'income' ? colors.brand.primary : colors.text.primary }
                    ]}>
                      {tx.type === 'income' ? '+' : '-'}
                      {blurValue(`$${tx.amount.toLocaleString()}`, '•••')}
                    </Text>
                  </View>
                  {i < recentTxs.length - 1 && <View style={styles.txDivider} />}
                </View>
              ))
            )}
          </GlassCard>
        </Animated.View>
      </ScrollView>
    </View>
  )
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function timeOfDay(): string {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function insightIcon(type: string): any {
  const map: Record<string, string> = {
    warning:     'warning-outline',
    tip:         'bulb-outline',
    achievement: 'trophy-outline',
    prediction:  'analytics-outline',
  }
  return map[type] ?? 'information-circle-outline'
}

function slugToLabel(slug: CategorySlug): string {
  const map: Record<CategorySlug, string> = {
    food:          'Food',
    transport:     'Transport',
    housing:       'Housing',
    health:        'Health',
    entertainment: 'Fun',
    shopping:      'Shopping',
    education:     'Education',
    travel:        'Travel',
    utilities:     'Utilities',
    savings:       'Savings',
    investment:    'Investing',
    income:        'Income',
    subscriptions: 'Subs',
    other:         'Other',
  }
  return map[slug] ?? slug
}

function categoryEmoji(slug: CategorySlug): string {
  const map: Record<CategorySlug, string> = {
    food: '🍔', transport: '🚗', housing: '🏠', health: '💊',
    entertainment: '🎬', shopping: '🛍️', education: '📚', travel: '✈️',
    utilities: '⚡', savings: '🏦', investment: '📈', income: '💵',
    subscriptions: '📱', other: '📦',
  }
  return map[slug] ?? '📦'
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  greeting: { ...typography.caption, color: colors.text.tertiary },
  appName:  { ...typography.heading.lg, color: colors.text.primary, fontFamily: 'Inter_700Bold' },
  headerActions: { flexDirection: 'row', gap: spacing.sm },
  iconBtn: {
    width: 40, height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    alignItems: 'center', justifyContent: 'center',
  },
  badge: {
    position: 'absolute', top: 8, right: 8,
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: colors.brand.primary,
  },
  scroll: { paddingHorizontal: spacing.lg, gap: spacing.md },

  // Hero
  heroCard: { padding: spacing.lg },
  balanceLabel: { ...typography.label.lg, color: colors.text.secondary, marginBottom: spacing.xs },
  balanceAmount: {
    ...typography.display.lg, color: colors.text.primary,
    fontFamily: 'Inter_700Bold', marginBottom: spacing.lg,
  },
  heroStats: { flexDirection: 'row', alignItems: 'center' },
  heroStat: { flex: 1, alignItems: 'center', gap: 4 },
  heroStatIcon: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.brand.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  heroStatLabel: { ...typography.caption, color: colors.text.tertiary },
  heroStatValue: {
    ...typography.body.sm, color: colors.text.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  heroDivider: { width: 1, height: 40, backgroundColor: colors.border.subtle },

  // Section
  sectionCard: { padding: spacing.lg },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: spacing.xs, marginBottom: -spacing.xs,
  },
  sectionTitle: {
    ...typography.heading.md, color: colors.text.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  sectionAction: { ...typography.body.sm, color: colors.brand.primary },

  // Ring
  ringContainer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  ringLegend: { flex: 1, gap: spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { ...typography.body.sm, color: colors.text.secondary, flex: 1 },
  legendValue: { ...typography.body.sm, color: colors.text.primary, fontFamily: 'Inter_500Medium' },

  // Insights
  insightCard: { padding: spacing.md },
  insightHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xs },
  insightType: { ...typography.label.sm, color: colors.text.tertiary },
  insightTitle: { ...typography.heading.sm, color: colors.text.primary, fontFamily: 'Inter_600SemiBold', marginBottom: 4 },
  insightBody: { ...typography.body.sm, color: colors.text.secondary, lineHeight: 18 },
  insightAction: { ...typography.body.sm, color: colors.brand.primary, marginTop: spacing.sm, fontFamily: 'Inter_500Medium' },

  // Transactions
  txRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  txIcon: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  txEmoji: { fontSize: 20 },
  txMeta: { flex: 1 },
  txMerchant: { ...typography.body.md, color: colors.text.primary, fontFamily: 'Inter_500Medium' },
  txDate: { ...typography.caption, color: colors.text.tertiary, marginTop: 2 },
  txAmount: { ...typography.body.md, fontFamily: 'Inter_600SemiBold' },
  txDivider: { height: 1, backgroundColor: colors.border.subtle, marginVertical: spacing.sm },
  emptyText: { ...typography.body.sm, color: colors.text.tertiary, textAlign: 'center', paddingVertical: spacing.lg },
})
