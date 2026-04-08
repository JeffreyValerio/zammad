/**
 * SpendingRing — Animated donut chart for category spending breakdown.
 * Uses SVG arcs with smooth spring animations. Each segment is tappable.
 */
import React, { useEffect, useState } from 'react'
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native'
import Svg, { Circle, G } from 'react-native-svg'
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated'
import { colors, typography } from '../../theme'
import type { CategorySlug } from '../../../../shared/types'

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

interface Segment {
  slug: CategorySlug
  label: string
  value: number
  color: string
}

interface SpendingRingProps {
  segments: Segment[]
  totalLabel?: string
  totalValue?: string
  size?: number
  strokeWidth?: number
  onSegmentPress?: (slug: CategorySlug) => void
}

export function SpendingRing({
  segments,
  totalLabel = 'Total',
  totalValue = '',
  size = 220,
  strokeWidth = 22,
  onSegmentPress,
}: SpendingRingProps) {
  const progress = useSharedValue(0)
  const [activeSegment, setActiveSegment] = useState<CategorySlug | null>(null)

  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const center = size / 2

  useEffect(() => {
    progress.value = withTiming(1, {
      duration: 900,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    })
  }, [segments])

  const total = segments.reduce((sum, s) => sum + s.value, 0)

  // Calculate cumulative offsets for each segment
  let accumulated = 0
  const arcs = segments.map((seg) => {
    const fraction = total > 0 ? seg.value / total : 0
    const dashLength = fraction * circumference
    const offset = accumulated
    accumulated += dashLength
    return { ...seg, dashLength, offset: circumference - offset }
  })

  const handleSegmentPress = (slug: CategorySlug) => {
    setActiveSegment(slug === activeSegment ? null : slug)
    onSegmentPress?.(slug)
  }

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {/* Track */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={colors.background.tertiary}
          strokeWidth={strokeWidth}
        />

        {/* Segments */}
        <G rotation="-90" origin={`${center}, ${center}`}>
          {arcs.map((arc) => (
            <SegmentArc
              key={arc.slug}
              arc={arc}
              center={center}
              radius={radius}
              circumference={circumference}
              strokeWidth={strokeWidth}
              progress={progress}
              isActive={activeSegment === arc.slug}
              onPress={() => handleSegmentPress(arc.slug)}
            />
          ))}
        </G>
      </Svg>

      {/* Center label */}
      <View style={styles.center} pointerEvents="none">
        <Text style={styles.centerValue}>{totalValue}</Text>
        <Text style={styles.centerLabel}>{totalLabel}</Text>
      </View>

      {/* Active segment tooltip */}
      {activeSegment && (() => {
        const seg = segments.find(s => s.slug === activeSegment)
        if (!seg) return null
        const pct = total > 0 ? ((seg.value / total) * 100).toFixed(1) : '0'
        return (
          <View style={styles.center} pointerEvents="none">
            <Text style={[styles.centerValue, { color: seg.color }]}>{pct}%</Text>
            <Text style={styles.centerLabel}>{seg.label}</Text>
          </View>
        )
      })()}
    </View>
  )
}

interface SegmentArcProps {
  arc: { slug: CategorySlug; color: string; dashLength: number; offset: number }
  center: number
  radius: number
  circumference: number
  strokeWidth: number
  progress: Animated.SharedValue<number>
  isActive: boolean
  onPress: () => void
}

function SegmentArc({ arc, center, radius, circumference, strokeWidth, progress, isActive, onPress }: SegmentArcProps) {
  const animatedProps = useAnimatedProps(() => {
    const animated = interpolate(progress.value, [0, 1], [0, arc.dashLength])
    return {
      strokeDasharray: `${animated} ${circumference - animated}`,
      strokeDashoffset: arc.offset,
    } as any
  })

  return (
    <AnimatedCircle
      cx={center}
      cy={center}
      r={radius}
      fill="none"
      stroke={arc.color}
      strokeWidth={isActive ? strokeWidth + 4 : strokeWidth}
      strokeLinecap="round"
      animatedProps={animatedProps}
      onPress={onPress}
    />
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerValue: {
    ...typography.display.sm,
    color: colors.text.primary,
    fontFamily: 'Inter_700Bold',
  },
  centerLabel: {
    ...typography.label.lg,
    color: colors.text.secondary,
    marginTop: 2,
  },
})
