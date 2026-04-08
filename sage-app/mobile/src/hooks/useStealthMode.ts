/**
 * useStealthMode — Blurs all financial figures on shake gesture.
 * This is a key UX differentiator: privacy in public without navigating menus.
 */
import { useState, useEffect, useCallback, useRef } from 'react'
import { Accelerometer } from 'expo-sensors'
import * as Haptics from 'expo-haptics'
import AsyncStorage from '@react-native-async-storage/async-storage'

const SHAKE_THRESHOLD = 2.4      // G-force threshold
const SHAKE_COOLDOWN  = 1200     // ms between shake triggers
const STORAGE_KEY     = '@sage/stealth_mode'

interface UseStealthModeReturn {
  isStealthActive: boolean
  toggleStealth: () => void
  blurValue: (value: string, placeholder?: string) => string
}

export function useStealthMode(): UseStealthModeReturn {
  const [isStealthActive, setIsStealthActive] = useState(false)
  const lastShake = useRef<number>(0)
  const lastAccel = useRef({ x: 0, y: 0, z: 0 })

  // Restore persisted state
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((val) => {
      if (val === 'true') setIsStealthActive(true)
    })
  }, [])

  // Shake detection
  useEffect(() => {
    Accelerometer.setUpdateInterval(80)

    const subscription = Accelerometer.addListener(({ x, y, z }) => {
      const dX = x - lastAccel.current.x
      const dY = y - lastAccel.current.y
      const dZ = z - lastAccel.current.z
      const delta = Math.sqrt(dX * dX + dY * dY + dZ * dZ)

      lastAccel.current = { x, y, z }

      const now = Date.now()
      if (delta > SHAKE_THRESHOLD && now - lastShake.current > SHAKE_COOLDOWN) {
        lastShake.current = now
        triggerStealth()
      }
    })

    return () => subscription.remove()
  }, [isStealthActive])

  const triggerStealth = useCallback(async () => {
    const next = !isStealthActive
    setIsStealthActive(next)
    await AsyncStorage.setItem(STORAGE_KEY, String(next))
    await Haptics.impactAsync(
      next
        ? Haptics.ImpactFeedbackStyle.Heavy
        : Haptics.ImpactFeedbackStyle.Light
    )
  }, [isStealthActive])

  const toggleStealth = useCallback(async () => {
    const next = !isStealthActive
    setIsStealthActive(next)
    await AsyncStorage.setItem(STORAGE_KEY, String(next))
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
  }, [isStealthActive])

  const blurValue = useCallback((value: string, placeholder = '••••') => {
    return isStealthActive ? placeholder : value
  }, [isStealthActive])

  return { isStealthActive, toggleStealth, blurValue }
}
