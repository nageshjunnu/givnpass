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
import { Avatar } from '../../components/Avatar';
import { radii, useTheme } from '../../theme';
import type { SignalComment } from '../../types/domain';

interface CommentsSheetProps {
  visible: boolean;
  comments: SignalComment[];
  onClose: () => void;
  onSubmit: (text: string, parentId: string | null) => Promise<void>;
}

export function CommentsSheet({ visible, comments, onClose, onSubmit }: CommentsSheetProps) {
  const t = useTheme();
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<SignalComment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const topLevel = comments.filter((c) => !c.parentId);
  const repliesByParent = new Map<string, SignalComment[]>();
  comments
    .filter((c) => c.parentId)
    .forEach((c) => {
      const list = repliesByParent.get(c.parentId!) || [];
      list.push(c);
      repliesByParent.set(c.parentId!, list);
    });

  const handleSend = async () => {
    const clean = text.trim();
    if (!clean || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit(clean, replyTo ? replyTo.id : null);
      setText('');
      setReplyTo(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]}>
        <View style={[styles.header, { borderBottomColor: t.border }]}>
          <Text style={[styles.title, { color: t.text }]}>Comments ({comments.length})</Text>
          <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: t.pill }]}>
            <Text style={{ color: t.text, fontWeight: '700' }}>✕</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.list}>
          {topLevel.length === 0 ? (
            <Text style={[styles.empty, { color: t.textSecondary }]}>
              No comments yet — share the first local update below.
            </Text>
          ) : (
            topLevel.map((c) => {
              const nested = repliesByParent.get(c.id) || [];
              return (
                <View key={c.id} style={styles.threadBlock}>
                  <View style={styles.commentRow}>
                    <Avatar uri={c.authorAvatar} name={c.authorName} size={32} />
                    <View style={[styles.bubble, { backgroundColor: t.panelSolid, borderColor: t.border }]}>
                      <Text style={[styles.author, { color: t.accent }]}>{c.authorName}</Text>
                      <Text style={[styles.body, { color: t.text }]}>{c.text}</Text>
                      <Pressable onPress={() => setReplyTo(c)} style={styles.replyBtn}>
                        <Text style={[styles.replyLabel, { color: t.textMuted }]}>Reply</Text>
                      </Pressable>
                    </View>
                  </View>

                  {nested.map((r) => (
                    <View key={r.id} style={[styles.commentRow, styles.nestedRow]}>
                      <Avatar uri={r.authorAvatar} name={r.authorName} size={26} />
                      <View style={[styles.bubble, { backgroundColor: t.cardInner, borderColor: t.border }]}>
                        <Text style={[styles.author, { color: t.accent }]}>{r.authorName}</Text>
                        <Text style={[styles.body, { color: t.text }]}>{r.text}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              );
            })
          )}
        </ScrollView>

        {replyTo ? (
          <View style={[styles.replyingBar, { backgroundColor: t.indigoSoft }]}>
            <Text style={{ color: t.accent, fontSize: 12, fontWeight: '700' }}>
              Replying to {replyTo.authorName}
            </Text>
            <Pressable onPress={() => setReplyTo(null)}>
              <Text style={{ color: t.accent, fontWeight: '800' }}>✕</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={[styles.composer, { borderTopColor: t.border, backgroundColor: t.panelSolid }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Write a helpful reply…"
            placeholderTextColor={t.textMuted}
            style={[styles.input, { backgroundColor: t.cardInner, color: t.text, borderColor: t.border }]}
          />
          <Pressable
            onPress={handleSend}
            disabled={!text.trim() || submitting}
            style={[styles.sendBtn, { backgroundColor: t.accent, opacity: text.trim() ? 1 : 0.5 }]}
          >
            <Text style={styles.sendText}>Reply</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 16, fontWeight: '800' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 14 },
  empty: { textAlign: 'center', paddingVertical: 28, fontSize: 13.5 },
  threadBlock: { gap: 8 },
  commentRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  nestedRow: { marginLeft: 34 },
  bubble: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 10,
    gap: 3,
  },
  author: { fontSize: 12.5, fontWeight: '700' },
  body: { fontSize: 13.5, lineHeight: 19 },
  replyBtn: { alignSelf: 'flex-start', marginTop: 3 },
  replyLabel: { fontSize: 11.5, fontWeight: '700' },
  replyingBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  composer: {
    padding: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 13.5,
  },
  sendBtn: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
