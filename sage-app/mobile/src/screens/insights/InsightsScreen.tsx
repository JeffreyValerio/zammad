/**
 * InsightsScreen — AI-powered financial analysis.
 * Shows: Financial DNA card, spending trends, predictive alerts, anomaly detection.
 */
import React, { useEffect } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'

import { colors, spacing, typography, radius, palette } from '../../theme'
import { GlassCard } from '../../components/ui/GlassCard'
import { MoneyFlow } from '../../components/charts/MoneyFlow'
import { useBudgetStore } from '../../store/useBudgetStore'
import { useStealthMode } from '../../hooks/useStealthMode'
import type { FinancialArchetype, SpendingInsight } from '../../../../shared/types'

const ARCHETYPE_DATA: Record<FinancialArchetype, { label: string; emoji: string; color: string; gradient: [string, string]; description: string }> = {
  guardian:  { label: 'The Guardian',  emoji: '🛡️', color: '#4CAF7D', gradient: ['#0A1F15', palette.navy[800]], description: 'Cautious, long-term planner. Your superpower is consistency.' },
  explorer:  { label: 'The Explorer',  emoji: '🧭', color: '#3B82F6', gradient: ['#0A0F1F', palette.navy[800]], description: 'You invest in experiences. Memories over things.' },
  builder:   { label: 'The Builder',   emoji: '🏗️', color: '#F97316', gradient: ['#1F0F05', palette.navy[800]], description: 'Asset accumulator. You build wealth brick by brick.' },
  connector: { label: 'The Connector', emoji: '🤝', color: '#EC4899', gradient: ['#1F0515', palette.navy[800]], description: 'Social spender. Relationships are your real investment.' },
  creator:   { label: 'The Creator',   emoji: '🎨', color: '#8B5CF6', gradient: ['#0F0A1F', palette.navy[800]], description: 'Invests in skills and tools. Growth is your currency.' },
  achiever:  { label: 'The Achiever',  emoji: '🏆', color: '#F4B942', gradient: ['#1F1505', palette.navy[800]], description: 'Quality signals status. You spend to signal and succeed.' },
}

export function InsightsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const { blurValue } = useStealthMode()
  const {
    insights, activeBudget, transactions,
    fetchInsights, dismissInsight, spentByCategory, monthlyTrend,
  } = useBudgetStore()

  useEffect(() => { fetchInsights() }, [])

  const spent = spentByCategory()
  const trend = monthlyTrend()
  const income = activeBudget?.totalIncome ?? 0

  const flowData = Object.entries(spent)
    .filter(([, v]) => v > 0)
    .map(([slug, amount]) => ({
      slug:       slug as any,
      label:      slugToLabel(slug),
      amount,
      color:      (colors.category as any)[slug] ?? colors.category.other,
      percentage: income > 0 ? (amount / income) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6)

  const activeInsights = insights.filter((i) => !i.dismissedAt)
  const dna = null as any // would come from user store

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Insights</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Financial DNA Card */}
        {dna ? (
          <DNACard archetype={dna.archetype} />
        ) : (
          <Animated.View entering={FadeInDown.delay(50).duration(400)}>
            <TouchableOpacity onPress={() => navigation.navigate('DNAQuiz')}>
              <LinearGradient
                colors={[palette.navy[800], '#0F0A1F']}
                style={styles.dnaPrompt}
              >
                <Text style={styles.dnaEmoji}>🧬</Text>
                <View style={styles.dnaPromptText}>
                  <Text style={styles.dnaPromptTitle}>Discover Your Financial DNA</Text>
                  <Text style={styles.dnaPromptSub}>5-question personality profile →</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Money Flow Chart */}
        {flowData.length > 0 && (
          <Animated.View entering={FadeInDown.delay(100).duration(400)}>
            <GlassCard style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Money Flow</Text>
              <Text style={styles.sectionSub}>Where this month's income goes</Text>
              <View style={{ marginTop: spacing.md }}>
                <MoneyFlow
                  income={income}
                  currency="$"
                  flows={flowData}
                  onFlowPress={(slug) => navigation.navigate('Transactions', { filterCategory: slug })}
                />
              </View>
            </GlassCard>
          </Animated.View>
        )}

        {/* Monthly Trend */}
        {trend.length >= 2 && (
          <Animated.View entering={FadeInDown.delay(150).duration(400)}>
            <GlassCard style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Monthly Trend</Text>
              <View style={styles.trendGrid}>
                {trend.slice(-3).map((m) => (
                  <View key={m.month} style={styles.trendMonth}>
                    <Text style={styles.trendLabel}>{formatMonth(m.month)}</Text>
                    <TrendBar income={m.income} expenses={m.expenses} />
                    <Text style={[
                      styles.trendSavings,
                      { color: m.savings >= 0 ? colors.brand.primary : colors.danger.default }
                    ]}>
                      {m.savings >= 0 ? '+' : ''}{blurValue(`$${(m.savings / 1000).toFixed(1)}K`, '••')}
                    </Text>
                  </View>
                ))}
              </View>
            </GlassCard>
          </Animated.View>
        )}

        {/* AI Insights */}
        {activeInsights.length > 0 && (
          <>
            <Text style={styles.sectionHeader}>Smart Alerts</Text>
            {activeInsights.map((insight, idx) => (
              <Animated.View
                key={insight.id}
                entering={FadeInDown.delay(200 + idx * 60).duration(400)}
              >
                <InsightCard insight={insight} onDismiss={dismissInsight} navigation={navigation} />
              </Animated.View>
            ))}
          </>
        )}

        {/* Phantom Budget CTA */}
        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
          <TouchableOpacity onPress={() => navigation.navigate('PhantomBudget')}>
            <GlassCard style={styles.phantomCTA} variant="gold">
              <View style={styles.phantomRow}>
                <Text style={styles.phantomEmoji}>👻</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.phantomTitle}>Phantom Budget</Text>
                  <Text style={styles.phantomSub}>Simulate alternative spending decisions →</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.accent.gold} />
              </View>
            </GlassCard>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  )
}

function DNACard({ archetype }: { archetype: FinancialArchetype }) {
  const data = ARCHETYPE_DATA[archetype]
  return (
    <Animated.View entering={FadeInDown.delay(50).duration(400)}>
      <LinearGradient colors={data.gradient} style={styles.dnaCard}>
        <Text style={styles.dnaArchetypeEmoji}>{data.emoji}</Text>
        <Text style={[styles.dnaArchetypeLabel, { color: data.color }]}>{data.label}</Text>
        <Text style={styles.dnaDescription}>{data.description}</Text>
      </LinearGradient>
    </Animated.View>
  )
}

function TrendBar({ income, expenses }: { income: number; expenses: number }) {
  const max = Math.max(income, expenses, 1)
  const incomeH = (income / max) * 80
  const expenseH = (expenses / max) * 80
  return (
    <View style={styles.barContainer}>
      <View style={[styles.bar, styles.barIncome, { height: incomeH }]} />
      <View style={[styles.bar, styles.barExpense, { height: expenseH }]} />
    </View>
  )
}

function InsightCard({ insight, onDismiss, navigation }: {
  insight: SpendingInsight
  onDismiss: (id: string) => void
  navigation: any
}) {
  const iconMap: Record<string, any> = {
    warning: 'warning-outline', tip: 'bulb-outline',
    achievement: 'trophy-outline', prediction: 'analytics-outline',
  }
  const colorMap: Record<string, string> = {
    warning: colors.danger.default, tip: colors.brand.primary,
    achievement: colors.accent.gold, prediction: colors.text.secondary,
  }

  return (
    <GlassCard style={styles.insightCard}>
      <View style={styles.insightHeader}>
        <Ionicons
          name={iconMap[insight.type] ?? 'information-circle-outline'}
          size={20}
          color={colorMap[insight.type] ?? colors.text.secondary}
        />
        <Text style={styles.insightTitle}>{insight.title}</Text>
        <TouchableOpacity onPress={() => onDismiss(insight.id)} style={styles.dismissBtn}>
          <Ionicons name="close" size={16} color={colors.text.tertiary} />
        </TouchableOpacity>
      </View>
      <Text style={styles.insightBody}>{insight.body}</Text>
      {insight.actionLabel && (
        <TouchableOpacity onPress={() => insight.actionRoute && navigation.navigate(insight.actionRoute)}>
          <Text style={styles.insightAction}>{insight.actionLabel} →</Text>
        </TouchableOpacity>
      )}
    </GlassCard>
  )
}

function formatMonth(yyyyMM: string): string {
  const [y, m] = yyyyMM.split('-')
  return new Date(+y, +m - 1).toLocaleDateString('en-US', { month: 'short' })
}

function slugToLabel(slug: string): string {
  const m: Record<string, string> = {
    food:'Food', transport:'Transport', housing:'Housing', health:'Health',
    entertainment:'Fun', shopping:'Shopping', education:'Education',
    travel:'Travel', utilities:'Utilities', savings:'Savings',
    investment:'Investing', income:'Income', subscriptions:'Subscriptions', other:'Other',
  }
  return m[slug] ?? slug
}

const styles = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: colors.background.primary },
  header:  { padding: spacing.lg },
  title:   { ...typography.heading.xl, color: colors.text.primary, fontFamily: 'Inter_700Bold' },
  scroll:  { padding: spacing.lg, gap: spacing.md },

  dnaPrompt: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    padding: spacing.lg, borderRadius: radius.lg,
    borderWidth: 1, borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  dnaEmoji: { fontSize: 36 },
  dnaPromptText: { flex: 1 },
  dnaPromptTitle: { ...typography.heading.md, color: colors.text.primary, fontFamily: 'Inter_600SemiBold' },
  dnaPromptSub:   { ...typography.body.sm, color: colors.text.secondary, marginTop: 2 },

  dnaCard: { padding: spacing.lg, borderRadius: radius.lg, alignItems: 'center', gap: spacing.sm },
  dnaArchetypeEmoji: { fontSize: 48 },
  dnaArchetypeLabel: { ...typography.heading.lg, fontFamily: 'Inter_700Bold' },
  dnaDescription:    { ...typography.body.md, color: colors.text.secondary, textAlign: 'center' },

  sectionCard:   { padding: spacing.lg },
  sectionTitle:  { ...typography.heading.md, color: colors.text.primary, fontFamily: 'Inter_600SemiBold' },
  sectionSub:    { ...typography.body.sm, color: colors.text.secondary, marginTop: 2 },
  sectionHeader: { ...typography.heading.md, color: colors.text.primary, fontFamily: 'Inter_600SemiBold', marginTop: spacing.xs },

  trendGrid:  { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.md },
  trendMonth: { alignItems: 'center', gap: spacing.xs },
  trendLabel: { ...typography.caption, color: colors.text.tertiary },
  barContainer: { flexDirection: 'row', gap: 4, alignItems: 'flex-end', height: 80 },
  bar: { width: 10, borderRadius: 4 },
  barIncome:  { backgroundColor: colors.brand.primary },
  barExpense: { backgroundColor: colors.danger.default },
  trendSavings: { ...typography.caption, fontFamily: 'Inter_600SemiBold' },

  insightCard: { padding: spacing.md },
  insightHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  insightTitle: { ...typography.heading.sm, color: colors.text.primary, fontFamily: 'Inter_600SemiBold', flex: 1 },
  dismissBtn: { padding: 4 },
  insightBody: { ...typography.body.sm, color: colors.text.secondary, lineHeight: 18 },
  insightAction: { ...typography.body.sm, color: colors.brand.primary, fontFamily: 'Inter_500Medium', marginTop: spacing.sm },

  phantomCTA: { padding: spacing.md },
  phantomRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  phantomEmoji: { fontSize: 28 },
  phantomTitle: { ...typography.heading.sm, color: colors.text.primary, fontFamily: 'Inter_600SemiBold' },
  phantomSub:   { ...typography.body.sm, color: colors.text.secondary, marginTop: 2 },
})
