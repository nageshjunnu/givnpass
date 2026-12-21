import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { HYDERABAD_LOCALITIES } from '../../constants/localities';
import { useDebounce } from '../../hooks/useDebounce';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import { feedRepository } from '../feed/feedRepository';

interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
  onApplyToFeed: (query: string) => void;
}

export function SearchModal({ visible, onClose, onApplyToFeed }: SearchModalProps) {
  const t = useTheme();
  const initialQuery = useAppStore((s) => s.searchQuery);
  const [query, setQuery] = useState(initialQuery);
  const debounced = useDebounce(query.trim(), 250);

  const searchResult = useQuery({
    queryKey: ['search-modal', debounced],
    queryFn: () =>
      feedRepository.getFeed({
        locality: 'Hyderabad',
        category: 'All',
        mode: 'for-you',
        sort: 'latest',
        q: debounced,
        page: 1,
      }),
    enabled: visible,
  });

  const items = searchResult.data?.items ?? [];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <SafeAreaView style={[styles.card, { backgroundColor: t.panelSolid, borderColor: t.borderStrong }]}>
          <View style={[styles.head, { borderBottomColor: t.border }]}>
            <View>
              <Text style={[styles.title, { color: t.text }]}>Search Hyderabad Signals</Text>
              <Text style={{ color: t.textSecondary, fontSize: 12 }}>
                Find localities, chai runs, metro updates & @handles
              </Text>
            </View>
            <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: t.pill }]}>
              <Text style={{ color: t.text, fontWeight: '700' }}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.body}>
            <View style={styles.inputRow}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Type Gachibowli, chai, metro, @handle…"
                placeholderTextColor={t.textMuted}
                autoFocus
                style={[styles.input, { backgroundColor: t.cardInner, color: t.text, borderColor: t.border }]}
              />
              {query.length > 0 ? (
                <Pressable onPress={() => setQuery('')} style={[styles.clearBtn, { backgroundColor: t.pill }]}>
                  <Text style={{ color: t.text, fontSize: 12, fontWeight: '700' }}>Clear</Text>
                </Pressable>
              ) : null}
            </View>

            <Text style={[styles.label, { color: t.textSecondary }]}>Quick Hyderabad Corridors</Text>
            <View style={styles.chips}>
              {HYDERABAD_LOCALITIES.map((loc) => (
                <Pressable
                  key={loc.id}
                  onPress={() => setQuery(loc.name)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: query.toLowerCase() === loc.name.toLowerCase() ? t.indigoSoft : t.pill,
                      borderColor: t.border,
                    },
                  ]}
                >
                  <Text style={{ color: t.text, fontSize: 12, fontWeight: '600' }}>📍 {loc.name}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.countRow}>
              <Text style={[styles.label, { color: t.textSecondary }]}>Matching Signals</Text>
              <Text style={{ color: t.accent, fontSize: 12, fontWeight: '800' }}>
                {items.length} found
              </Text>
            </View>

            <ScrollView style={styles.resultsList} contentContainerStyle={{ gap: 8 }}>
              {items.map((sig) => (
                <Pressable
                  key={sig.id}
                  onPress={() => onApplyToFeed(query)}
                  style={[styles.resultItem, { backgroundColor: t.cardInner, borderColor: t.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={[styles.resTitle, { color: t.text }]}>
                      {sig.title}
                    </Text>
                    <Text style={{ color: t.textMuted, fontSize: 11.5 }}>
                      📍 {sig.zone} · {sig.author?.name || 'Neighbor'}
                    </Text>
                  </View>
                  <Text style={[styles.catBadge, { color: t.accent }]}>{sig.category}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Button
              label="Apply Filter to Main Feed"
              onPress={() => onApplyToFeed(query.trim())}
            />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
    justifyContent: 'center',
    padding: 14,
  },
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    maxHeight: '86%',
    overflow: 'hidden',
  },
  head: {
    padding: 16,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 16, fontWeight: '800' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, gap: 12 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    height: 44,
    borderRadius: radii.full,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 13.5,
  },
  clearBtn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: radii.full },
  label: { fontSize: 12, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.full, borderWidth: 1 },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resultsList: { maxHeight: 200 },
  resultItem: {
    padding: 11,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  resTitle: { fontSize: 13, fontWeight: '700' },
  catBadge: { fontSize: 11, fontWeight: '800' },
});
