import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity, Alert } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { colors, spacing, typography, radius } from '../../theme'
import { GlassCard } from '../../components/ui/GlassCard'
import { useStealthMode } from '../../hooks/useStealthMode'

export function SettingsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const { isStealthActive, toggleStealth } = useStealthMode()
  const [biometrics, setBiometrics] = useState(false)
  const [emailSync, setEmailSync] = useState(false)
  const [bankSync, setBankSync] = useState(false)
  const [notifications, setNotifications] = useState(true)

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>You</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile */}
        <GlassCard style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>S</Text>
          </View>
          <View>
            <Text style={styles.profileName}>Sage User</Text>
            <Text style={styles.profileEmail}>user@example.com</Text>
          </View>
          <TouchableOpacity style={styles.editProfile}>
            <Ionicons name="pencil-outline" size={16} color={colors.text.secondary} />
          </TouchableOpacity>
        </GlassCard>

        {/* Privacy */}
        <SettingsSection title="Privacy">
          <SettingRow
            icon="eye-off-outline"
            label="Stealth Mode"
            description="Shake to blur all figures"
            right={<Switch value={isStealthActive} onValueChange={toggleStealth} trackColor={{ true: colors.brand.primary }} />}
          />
          <SettingRow
            icon="finger-print-outline"
            label="Biometric Lock"
            description="Require Face ID / Touch ID"
            right={<Switch value={biometrics} onValueChange={setBiometrics} trackColor={{ true: colors.brand.primary }} />}
          />
        </SettingsSection>

        {/* Integrations */}
        <SettingsSection title="Integrations">
          <SettingRow
            icon="mail-outline"
            label="Email Sync"
            description="Parse Gmail / Outlook receipts"
            right={
              emailSync
                ? <Switch value={true} onValueChange={() => setEmailSync(false)} trackColor={{ true: colors.brand.primary }} />
                : (
                  <TouchableOpacity
                    style={styles.connectBtn}
                    onPress={() => navigation.navigate('ConnectEmail')}
                  >
                    <Text style={styles.connectBtnText}>Connect</Text>
                  </TouchableOpacity>
                )
            }
          />
          <SettingRow
            icon="link-outline"
            label="Bank Sync"
            description="Auto-import transactions"
            right={
              bankSync
                ? <Switch value={true} onValueChange={() => setBankSync(false)} trackColor={{ true: colors.brand.primary }} />
                : (
                  <TouchableOpacity
                    style={styles.connectBtn}
                    onPress={() => navigation.navigate('ConnectBank')}
                  >
                    <Text style={styles.connectBtnText}>Connect</Text>
                  </TouchableOpacity>
                )
            }
          />
        </SettingsSection>

        {/* Notifications */}
        <SettingsSection title="Notifications">
          <SettingRow
            icon="notifications-outline"
            label="Smart Alerts"
            description="Budget warnings and insights"
            right={<Switch value={notifications} onValueChange={setNotifications} trackColor={{ true: colors.brand.primary }} />}
          />
        </SettingsSection>

        {/* Financial DNA */}
        <SettingsSection title="Profile">
          <SettingRow
            icon="cellular-outline"
            label="Financial DNA"
            description="Retake personality quiz"
            right={<Ionicons name="chevron-forward" size={18} color={colors.text.tertiary} />}
            onPress={() => navigation.navigate('DNAQuiz')}
          />
          <SettingRow
            icon="download-outline"
            label="Export Data"
            description="CSV of all transactions"
            right={<Ionicons name="chevron-forward" size={18} color={colors.text.tertiary} />}
            onPress={() => Alert.alert('Export', 'CSV export coming soon.')}
          />
        </SettingsSection>

        {/* Danger zone */}
        <SettingsSection title="Account">
          <TouchableOpacity
            style={styles.dangerRow}
            onPress={() => Alert.alert('Sign out', 'Are you sure you want to sign out?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Sign out', style: 'destructive' },
            ])}
          >
            <Ionicons name="log-out-outline" size={20} color={colors.danger.default} />
            <Text style={styles.dangerText}>Sign out</Text>
          </TouchableOpacity>
        </SettingsSection>

        <Text style={styles.version}>Sage v1.0.0 · Built with intention</Text>
      </ScrollView>
    </View>
  )
}

function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <GlassCard style={styles.sectionCard}>
        {children}
      </GlassCard>
    </View>
  )
}

function SettingRow({ icon, label, description, right, onPress }: {
  icon: any; label: string; description: string
  right: React.ReactNode; onPress?: () => void
}) {
  const Wrapper = onPress ? TouchableOpacity : View
  return (
    <Wrapper style={styles.settingRow} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon} size={18} color={colors.text.secondary} />
      </View>
      <View style={styles.settingMeta}>
        <Text style={styles.settingLabel}>{label}</Text>
        <Text style={styles.settingDesc}>{description}</Text>
      </View>
      {right}
    </Wrapper>
  )
}

const styles = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: colors.background.primary },
  header:  { padding: spacing.lg },
  title:   { ...typography.heading.xl, color: colors.text.primary, fontFamily: 'Inter_700Bold' },
  scroll:  { padding: spacing.lg, gap: spacing.md },

  profileCard: {
    flexDirection: 'row', alignItems: 'center',
    padding: spacing.lg, gap: spacing.md,
  },
  avatar: {
    width: 52, height: 52, borderRadius: radius.full,
    backgroundColor: colors.brand.dim, alignItems: 'center', justifyContent: 'center',
  },
  avatarText:   { ...typography.heading.md, color: colors.text.primary, fontFamily: 'Inter_700Bold' },
  profileName:  { ...typography.heading.sm, color: colors.text.primary, fontFamily: 'Inter_600SemiBold' },
  profileEmail: { ...typography.body.sm, color: colors.text.secondary, marginTop: 2 },
  editProfile:  { marginLeft: 'auto' as any, padding: spacing.sm },

  section:      { gap: spacing.xs },
  sectionTitle: { ...typography.label.lg, color: colors.text.tertiary, paddingHorizontal: spacing.xs },
  sectionCard:  { overflow: 'hidden' },

  settingRow:  {
    flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.border.subtle,
  },
  settingIcon: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center', justifyContent: 'center',
  },
  settingMeta:  { flex: 1 },
  settingLabel: { ...typography.body.md, color: colors.text.primary, fontFamily: 'Inter_500Medium' },
  settingDesc:  { ...typography.caption, color: colors.text.tertiary, marginTop: 2 },

  connectBtn: {
    paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.sm, backgroundColor: colors.brand.surface,
    borderWidth: 1, borderColor: colors.border.brand,
  },
  connectBtnText: { ...typography.caption, color: colors.brand.primary, fontFamily: 'Inter_600SemiBold' },

  dangerRow: {
    flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md,
  },
  dangerText: { ...typography.body.md, color: colors.danger.default, fontFamily: 'Inter_500Medium' },

  version: { ...typography.caption, color: colors.text.tertiary, textAlign: 'center', marginTop: spacing.md },
})
