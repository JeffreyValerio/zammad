/**
 * MoneyFlow — Visual Sankey-style chart showing income → category spending.
 * Unique differentiator: animated "rivers" that show where money flows.
 * Tapping a stream highlights all related transactions.
 */
import React, { useCallback } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native'
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg'
import Animated, {
  useSharedValue,
  withTiming,
  useAnimatedStyle,
  Easing,
} from 'react-native-reanimated'
import { colors, typography, spacing } from '../../theme'
import type { CategorySlug } from '../../../../shared/types'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

interface FlowNode {
  slug: CategorySlug
  label: string
  amount: number
  color: string
  percentage: number
}

interface MoneyFlowProps {
  income: number
  currency: string
  flows: FlowNode[]
  onFlowPress?: (slug: CategorySlug) => void
}

export function MoneyFlow({ income, currency, flows, onFlowPress }: MoneyFlowProps) {
  const chartWidth = SCREEN_WIDTH - spacing.lg * 2
  const chartHeight = 280
  const nodeWidth = 12
  const incomeX = 20
  const expenseX = chartWidth - nodeWidth - 20
  const incomeY = chartHeight / 2
  const totalExpenses = flows.reduce((s, f) => s + f.amount, 0)
  const savings = income - totalExpenses
  const savingsPercentage = income > 0 ? (savings / income) * 100 : 0

  // Vertical positions for each category node
  const nodeHeight = chartHeight * 0.8
  const nodeSpacing = nodeHeight / (flows.length + 1)

  const allFlows = [
    ...flows,
    ...(savings > 0 ? [{
      slug: 'savings' as CategorySlug,
      label: 'Savings',
      amount: savings,
      color: colors.brand.primary,
      percentage: savingsPercentage,
    }] : []),
  ]

  return (
    <View style={styles.container}>
      <Svg width={chartWidth} height={chartHeight}>
        <Defs>
          {allFlows.map((flow, i) => (
            <LinearGradient
              key={flow.slug}
              id={`grad_${flow.slug}`}
              x1="0%" y1="0%" x2="100%" y2="0%"
            >
              <Stop offset="0%" stopColor={colors.brand.primary} stopOpacity={0.6} />
              <Stop offset="100%" stopColor={flow.color} stopOpacity={0.8} />
            </LinearGradient>
          ))}
        </Defs>

        {/* Flow paths */}
        {allFlows.map((flow, i) => {
          const targetY = (chartHeight * 0.1) + (i + 1) * (nodeHeight / (allFlows.length + 1))
          const streamHeight = income > 0 ? (flow.amount / income) * (nodeHeight * 0.55) : 4
          const halfH = streamHeight / 2

          const path = buildFlowPath(
            incomeX + nodeWidth,
            incomeY,
            expenseX,
            targetY,
            halfH,
          )

          return (
            <Path
              key={flow.slug}
              d={path}
              fill={`url(#grad_${flow.slug})`}
              opacity={0.75}
              onPress={() => onFlowPress?.(flow.slug)}
            />
          )
        })}

        {/* Income node */}
        <Path
          d={`M ${incomeX} ${incomeY - nodeHeight * 0.35}
              L ${incomeX} ${incomeY + nodeHeight * 0.35}
              Q ${incomeX + nodeWidth} ${incomeY + nodeHeight * 0.35} ${incomeX + nodeWidth} ${incomeY + nodeHeight * 0.3}
              L ${incomeX + nodeWidth} ${incomeY - nodeHeight * 0.3}
              Q ${incomeX + nodeWidth} ${incomeY - nodeHeight * 0.35} ${incomeX} ${incomeY - nodeHeight * 0.35} Z`}
          fill={colors.brand.primary}
        />

        {/* Category nodes */}
        {allFlows.map((flow, i) => {
          const targetY = (chartHeight * 0.1) + (i + 1) * (nodeHeight / (allFlows.length + 1))
          const nodeH = income > 0 ? (flow.amount / income) * (nodeHeight * 0.55) : 6
          return (
            <Path
              key={`node_${flow.slug}`}
              d={`M ${expenseX} ${targetY - nodeH / 2}
                  Q ${expenseX + nodeWidth} ${targetY - nodeH / 2} ${expenseX + nodeWidth} ${targetY - nodeH / 2 + 4}
                  L ${expenseX + nodeWidth} ${targetY + nodeH / 2 - 4}
                  Q ${expenseX + nodeWidth} ${targetY + nodeH / 2} ${expenseX} ${targetY + nodeH / 2} Z`}
              fill={flow.color}
              onPress={() => onFlowPress?.(flow.slug)}
            />
          )
        })}
      </Svg>

      {/* Category labels — right side */}
      <View style={[StyleSheet.absoluteFill, { left: expenseX + nodeWidth + 8 }]}>
        {allFlows.map((flow, i) => {
          const targetY = (chartHeight * 0.1) + (i + 1) * (nodeHeight / (allFlows.length + 1))
          return (
            <View
              key={`label_${flow.slug}`}
              style={[styles.label, { top: targetY - 14 }]}
            >
              <Text style={[styles.labelName, { color: flow.color }]}>{flow.label}</Text>
              <Text style={styles.labelAmount}>
                {flow.percentage.toFixed(0)}%
              </Text>
            </View>
          )
        })}
      </View>

      {/* Income label — left */}
      <View style={styles.incomeLabel}>
        <Text style={styles.incomeText}>Income</Text>
        <Text style={styles.incomeAmount}>{currency}{income.toLocaleString()}</Text>
      </View>
    </View>
  )
}

function buildFlowPath(
  x1: number, y1: number,
  x2: number, y2: number,
  halfH: number,
): string {
  const cpX = (x1 + x2) / 2
  const topY1 = y1 - halfH
  const botY1 = y1 + halfH
  const topY2 = y2 - halfH
  const botY2 = y2 + halfH

  return [
    `M ${x1} ${topY1}`,
    `C ${cpX} ${topY1}, ${cpX} ${topY2}, ${x2} ${topY2}`,
    `L ${x2} ${botY2}`,
    `C ${cpX} ${botY2}, ${cpX} ${botY1}, ${x1} ${botY1}`,
    'Z',
  ].join(' ')
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  label: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  labelName: {
    ...typography.caption,
    fontFamily: 'Inter_500Medium',
  },
  labelAmount: {
    ...typography.caption,
    color: colors.text.tertiary,
  },
  incomeLabel: {
    position: 'absolute',
    top: '35%',
    left: 0,
    transform: [{ translateX: -8 }],
    alignItems: 'flex-end',
  },
  incomeText: {
    ...typography.label.sm,
    color: colors.text.secondary,
  },
  incomeAmount: {
    ...typography.body.sm,
    color: colors.text.primary,
    fontFamily: 'Inter_600SemiBold',
  },
})
