import React, { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList,
  TextInput, TouchableOpacity, Modal,
} from 'react-native'
import Animated, { FadeInDown, SlideInRight, SlideOutLeft } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'

import { colors, spacing, typography, radius } from '../../theme'
import { GlassCard } from '../../components/ui/GlassCard'
import { Button } from '../../components/ui/Button'
import { useBudgetStore } from '../../store/useBudgetStore'
import { useStealthMode } from '../../hooks/useStealthMode'
import type { Transaction, CategorySlug } from '../../../../shared/types'

const CATEGORIES: Array<{ slug: CategorySlug; label: string; emoji: string; color: string }> = [
  { slug: 'food',          label: 'Food',          emoji: '🍔', color: colors.category.food },
  { slug: 'transport',     label: 'Transport',     emoji: '🚗', color: colors.category.transport },
  { slug: 'housing',       label: 'Housing',       emoji: '🏠', color: colors.category.housing },
  { slug: 'health',        label: 'Health',        emoji: '💊', color: colors.category.health },
  { slug: 'entertainment', label: 'Fun',           emoji: '🎬', color: colors.category.entertainment },
  { slug: 'shopping',      label: 'Shopping',      emoji: '🛍️', color: colors.category.shopping },
  { slug: 'education',     label: 'Education',     emoji: '📚', color: colors.category.education },
  { slug: 'travel',        label: 'Travel',        emoji: '✈️', color: colors.category.travel },
  { slug: 'utilities',     label: 'Utilities',     emoji: '⚡', color: colors.category.utilities },
  { slug: 'subscriptions', label: 'Subscriptions', emoji: '📱', color: colors.category.subscriptions },
  { slug: 'income',        label: 'Income',        emoji: '💵', color: colors.category.income },
  { slug: 'savings',       label: 'Savings',       emoji: '🏦', color: colors.category.savings },
  { slug: 'other',         label: 'Other',         emoji: '📦', color: colors.category.other },
]

export function TransactionsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const { blurValue } = useStealthMode()
  const { transactions, addTransaction, deleteTransaction } = useBudgetStore()
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all')

  const filtered = transactions.filter((tx) => {
    const matchSearch = search
      ? tx.merchant.toLowerCase().includes(search.toLowerCase()) ||
        tx.description?.toLowerCase().includes(search.toLowerCase())
      : true
    const matchFilter = filter === 'all' ? true : tx.type === filter
    return matchSearch && matchFilter
  })

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Transactions</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowAdd(true)}>
          <Ionicons name="add" size={22} color={colors.text.inverse} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color={colors.text.tertiary} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search transactions…"
            placeholderTextColor={colors.text.tertiary}
          />
          {search !== '' && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={colors.text.tertiary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter chips */}
      <View style={styles.filters}>
        {(['all', 'income', 'expense'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.chip, filter === f && styles.chipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(tx) => tx.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 30).duration(300)}>
            <TransactionRow tx={item} blurValue={blurValue} onDelete={deleteTransaction} />
          </Animated.View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>💸</Text>
            <Text style={styles.emptyText}>No transactions found</Text>
          </View>
        }
      />

      {/* Add transaction modal */}
      <AddTransactionModal
        visible={showAdd}
        onClose={() => setShowAdd(false)}
        onSave={addTransaction}
      />
    </View>
  )
}

function TransactionRow({ tx, blurValue, onDelete }: {
  tx: Transaction
  blurValue: (v: string, p?: string) => string
  onDelete: (id: string) => void
}) {
  const cat = CATEGORIES.find((c) => c.slug === tx.category) ?? CATEGORIES[CATEGORIES.length - 1]

  const handleLongPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    // Could show action sheet; simplified here
  }

  return (
    <TouchableOpacity
      style={styles.txRow}
      onLongPress={handleLongPress}
      activeOpacity={0.75}
    >
      <View style={[styles.txIcon, { backgroundColor: `${cat.color}20` }]}>
        <Text style={styles.txEmoji}>{cat.emoji}</Text>
      </View>
      <View style={styles.txMeta}>
        <Text style={styles.txMerchant} numberOfLines={1}>{tx.merchant}</Text>
        <View style={styles.txSubRow}>
          <View style={[styles.txCatBadge, { backgroundColor: `${cat.color}18` }]}>
            <Text style={[styles.txCatText, { color: cat.color }]}>{cat.label}</Text>
          </View>
          <Text style={styles.txDate}>
            {new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </Text>
          {tx.source === 'email' && (
            <Ionicons name="mail-outline" size={11} color={colors.text.tertiary} />
          )}
          {tx.source === 'bank_sync' && (
            <Ionicons name="link-outline" size={11} color={colors.text.tertiary} />
          )}
        </View>
      </View>
      <Text style={[
        styles.txAmount,
        { color: tx.type === 'income' ? colors.brand.primary : colors.text.primary }
      ]}>
        {tx.type === 'income' ? '+' : '-'}
        {blurValue(`$${tx.amount.toLocaleString()}`, '•••')}
      </Text>
    </TouchableOpacity>
  )
}

interface AddForm {
  amount:   string
  merchant: string
  type:     'expense' | 'income'
  category: CategorySlug
  date:     string
}

function AddTransactionModal({ visible, onClose, onSave }: {
  visible: boolean
  onClose: () => void
  onSave:  (tx: Omit<Transaction, 'id'>) => Promise<void>
}) {
  const [form, setForm] = useState<AddForm>({
    amount: '', merchant: '', type: 'expense',
    category: 'other', date: new Date().toISOString(),
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    const amount = parseFloat(form.amount)
    if (!amount || !form.merchant.trim()) return
    setSaving(true)
    try {
      await onSave({
        amount,
        currency: 'USD',
        type:        form.type,
        category:    form.category,
        merchant:    form.merchant.trim(),
        date:        form.date,
        source:      'manual',
        confidence:  1,
      })
      onClose()
      setForm({ amount: '', merchant: '', type: 'expense', category: 'other', date: new Date().toISOString() })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.modal}>
        <View style={styles.modalHandle} />
        <Text style={styles.modalTitle}>Add Transaction</Text>

        {/* Type toggle */}
        <View style={styles.typeToggle}>
          {(['expense', 'income'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.typeBtn, form.type === t && styles.typeBtnActive]}
              onPress={() => setForm((f) => ({ ...f, type: t }))}
            >
              <Text style={[styles.typeBtnText, form.type === t && styles.typeBtnTextActive]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Amount */}
        <TextInput
          style={styles.amountInput}
          value={form.amount}
          onChangeText={(v) => setForm((f) => ({ ...f, amount: v }))}
          placeholder="0.00"
          placeholderTextColor={colors.text.tertiary}
          keyboardType="decimal-pad"
        />

        {/* Merchant */}
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Merchant / Description</Text>
          <TextInput
            style={styles.fieldInput}
            value={form.merchant}
            onChangeText={(v) => setForm((f) => ({ ...f, merchant: v }))}
            placeholder="e.g. Starbucks"
            placeholderTextColor={colors.text.tertiary}
          />
        </View>

        {/* Category picker */}
        <Text style={styles.fieldLabel}>Category</Text>
        <View style={styles.categoryGrid}>
          {CATEGORIES.filter(c => c.slug !== 'income' || form.type === 'income').map((cat) => (
            <TouchableOpacity
              key={cat.slug}
              style={[styles.catItem, form.category === cat.slug && { backgroundColor: `${cat.color}25`, borderColor: cat.color }]}
              onPress={() => setForm((f) => ({ ...f, category: cat.slug }))}
            >
              <Text style={styles.catEmoji}>{cat.emoji}</Text>
              <Text style={[styles.catLabel, form.category === cat.slug && { color: cat.color }]}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.modalActions}>
          <Button label="Cancel" onPress={onClose} variant="secondary" style={{ flex: 1 }} />
          <Button label="Save" onPress={handleSave} loading={saving} style={{ flex: 2 }} />
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.primary },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg },
  title:  { ...typography.heading.xl, color: colors.text.primary, fontFamily: 'Inter_700Bold' },
  addBtn: {
    width: 36, height: 36, borderRadius: radius.full,
    backgroundColor: colors.brand.primary, alignItems: 'center', justifyContent: 'center',
  },
  searchRow: { paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.background.secondary,
    borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 10,
  },
  searchInput: { flex: 1, ...typography.body.md, color: colors.text.primary },
  filters: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.full, backgroundColor: colors.background.secondary,
    borderWidth: 1, borderColor: colors.border.default,
  },
  chipActive: { backgroundColor: colors.brand.surface, borderColor: colors.border.brand },
  chipText: { ...typography.caption, color: colors.text.secondary, fontFamily: 'Inter_500Medium' },
  chipTextActive: { color: colors.brand.primary },
  list: { padding: spacing.lg },
  separator: { height: 1, backgroundColor: colors.border.subtle, marginVertical: spacing.xs },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyEmoji: { fontSize: 40, marginBottom: spacing.md },
  emptyText: { ...typography.body.md, color: colors.text.tertiary },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  txIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  txEmoji: { fontSize: 22 },
  txMeta: { flex: 1 },
  txMerchant: { ...typography.body.md, color: colors.text.primary, fontFamily: 'Inter_500Medium' },
  txSubRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  txCatBadge: { borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2 },
  txCatText: { ...typography.caption, fontFamily: 'Inter_500Medium' },
  txDate: { ...typography.caption, color: colors.text.tertiary },
  txAmount: { ...typography.body.md, fontFamily: 'Inter_600SemiBold' },

  modal: {
    flex: 1, backgroundColor: colors.background.primary,
    padding: spacing.lg, paddingTop: spacing.md,
  },
  modalHandle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: colors.border.default, alignSelf: 'center', marginBottom: spacing.lg,
  },
  modalTitle: { ...typography.heading.lg, color: colors.text.primary, fontFamily: 'Inter_700Bold', marginBottom: spacing.lg },
  typeToggle: { flexDirection: 'row', backgroundColor: colors.background.secondary, borderRadius: radius.md, padding: 4, marginBottom: spacing.lg },
  typeBtn: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.sm },
  typeBtnActive: { backgroundColor: colors.brand.primary },
  typeBtnText: { ...typography.body.sm, color: colors.text.secondary, fontFamily: 'Inter_500Medium' },
  typeBtnTextActive: { color: colors.text.inverse },
  amountInput: {
    ...typography.display.md, color: colors.text.primary, fontFamily: 'Inter_700Bold',
    textAlign: 'center', marginBottom: spacing.lg,
    borderBottomWidth: 2, borderColor: colors.brand.primary, paddingBottom: spacing.sm,
  },
  field: { marginBottom: spacing.md },
  fieldLabel: { ...typography.label.lg, color: colors.text.secondary, marginBottom: spacing.xs },
  fieldInput: {
    ...typography.body.md, color: colors.text.primary,
    backgroundColor: colors.background.secondary,
    borderRadius: radius.md, padding: spacing.md,
  },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.md },
  catItem: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: spacing.md, paddingVertical: 8,
    borderRadius: radius.md, backgroundColor: colors.background.secondary,
    borderWidth: 1, borderColor: 'transparent',
  },
  catEmoji: { fontSize: 16 },
  catLabel: { ...typography.body.sm, color: colors.text.secondary },
  modalActions: { flexDirection: 'row', gap: spacing.md, marginTop: 'auto' as any },
})
