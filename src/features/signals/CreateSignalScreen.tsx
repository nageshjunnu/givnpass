import type { PostMedia } from '../../types/domain';
import { mediaUri, MAX_POST_BYTES } from '../../api/media';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { VideoPlayer } from '../../components/VideoPlayer';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { errorMessage } from '../../api/client';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import {
  EXPIRY_HOUR_OPTIONS,
  SIGNAL_CATEGORIES,
  SignalCategoryId,
} from '../../constants/categories';
import { HYDERABAD_LOCALITIES } from '../../constants/localities';
import type { MainStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { useDraftsStore } from '../../store/draftsStore';
import { radii, useTheme } from '../../theme';
import { scanSignalBeforePublish } from '../../utils/moderation';
import { signalsRepository } from './signalsRepository';

export function CreateSignalScreen({
  route,
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'CreateSignal'>) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const showToast = useAppStore((s) => s.showToast);
  const saveDraft = useDraftsStore((s) => s.saveDraft);
  const deleteDraft = useDraftsStore((s) => s.deleteDraft);

  const initialDraft = route.params?.draft;

  const [title, setTitle] = useState(initialDraft?.title || '');
  const [body, setBody] = useState(initialDraft?.body || '');
  const [zone, setZone] = useState(initialDraft?.zone || user?.zone || 'Jubilee Hills');
  const [category, setCategory] = useState<Exclude<SignalCategoryId, 'All'>>(
    initialDraft?.category || 'Food',
  );
  const [expiryHours, setExpiryHours] = useState<number>(initialDraft?.expiryHours || 6);
  const [ctaLabel, setCtaLabel] = useState(initialDraft?.ctaLabel || 'Visit spot');
  const [mediaItems, setMediaItems] = useState<PostMedia[]>(
    () =>
      initialDraft?.mediaItems ??
      (initialDraft?.videoUrl
        ? [{ type: 'video', uri: initialDraft.videoUrl }]
        : (initialDraft?.imageUrls.map((uri) => ({ uri, type: 'image' })) ?? [])),
  );
  const [selected, setSelected] = useState(0);
  const preview = mediaItems[selected];
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '4:3'>(initialDraft?.aspectRatio || '1:1');
  const [shareToStory, setShareToStory] = useState(
    initialDraft?.shareToStory ?? Boolean(route.params?.shareToStory),
  );
  const [scheduleInHours, setScheduleInHours] = useState<number>(0);
  const [includePoll, setIncludePoll] = useState(Boolean(initialDraft?.pollQuestion));
  const [pollQuestion, setPollQuestion] = useState(initialDraft?.pollQuestion || '');
  const [pollOptA, setPollOptA] = useState(initialDraft?.pollOptions?.[0] || 'Yes, count me in');
  const [pollOptB, setPollOptB] = useState(initialDraft?.pollOptions?.[1] || 'Maybe later');

  const [progress, setProgress] = useState('');
  const cats = SIGNAL_CATEGORIES.filter((c) => c.id !== 'All');

  const pickMedia = async () => {
    try {
      await selectMedia();
    } catch (error) {
      showToast(errorMessage(error), 'error');
    }
  };

  const selectMedia = async () => {
    let assets: Array<
      Pick<ImagePicker.ImagePickerAsset, 'uri' | 'type' | 'fileSize' | 'fileName' | 'mimeType'>
    >;
    if (Platform.OS === 'web') {
      // The Expo web picker requires browser playback before it returns a file.
      // Let the server decode formats the current browser cannot preview.
      const files = await new Promise<File[]>((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.multiple = true;
        input.accept =
          'image/*,video/*,.heic,.heif,.mkv,.mov,.avi,.3gp,.m4v,.wmv,.flv,.mpg,.mpeg,.ts';
        input.onchange = () => resolve(Array.from(input.files ?? []));
        input.oncancel = () => resolve([]);
        input.click();
      });
      assets = files.map((file) => ({
        uri: URL.createObjectURL(file),
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      }));
    } else {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        orderedSelection: true,
        selectionLimit: 10 - mediaItems.length,
        quality: 1,
        allowsEditing: false,
      });
      if (res.canceled) return;
      assets = res.assets;
    }
    if (!assets.length) return;
    const names = assets.map((a) => a.fileName || 'media');
    const mod = scanSignalBeforePublish({ title, body, mediaNames: names });

    if (!mod.safe) {
      haptics.error();
      showToast(mod.reason || 'Media blocked by safety filter', 'error');
      return;
    }

    if (assets.length + mediaItems.length > 10)
      throw new Error('Choose up to 10 attachments per post.');
    if (assets.some((file) => (file.fileSize ?? 0) > MAX_POST_BYTES))
      throw new Error('Choose files up to 128 MB each.');
    const added = assets.map((asset): PostMedia => {
      const mime = asset.mimeType || '';
      const name = asset.fileName || asset.uri;
      const video =
        asset.type === 'video' ||
        mime.startsWith('video/') ||
        /\.(mp4|mov|webm|m4v|avi|mkv|3gp|flv|mpg|mpeg|ts|wmv)$/i.test(name);
      const gif = mime === 'image/gif' || /\.gif$/i.test(name);
      return { uri: asset.uri, type: video ? 'video' : gif ? 'gif' : 'image' };
    });
    setSelected(mediaItems.length);
    setMediaItems([...mediaItems, ...added]);
  };

  const aiPolish = () => {
    haptics.selection();
    const templates: Record<Exclude<SignalCategoryId, 'All'>, { title: string; body: string }> = {
      Food: {
        title: `Fresh Irani Chai & Osmania Biscuits in ${zone} ☕`,
        body: `Steaming kettle on right now near ${zone}! Swing by for a quick chai break and catch up with neighbors.`,
      },
      Transit: {
        title: `Smooth Feeder & Metro Corridor Update — ${zone} 🚇`,
        body: `Trains and electric shuttles around ${zone} are running with minimal wait right now.`,
      },
      Events: {
        title: `Open Community Hangout & Demo Table in ${zone} ✨`,
        body: `Hosting an informal evening meetup in ${zone}—bring your ideas, sketches, or laptop!`,
      },
      Help: {
        title: `Quick Neighbor Assistance Needed in ${zone} 🤝`,
        body: `Looking for a quick 5-minute hand near ${zone}. Happy to treat filter coffee nearby!`,
      },
      Deals: {
        title: `2 Spare Community Passes Available in ${zone} 🎟️`,
        body: `Two extra passes for tonight’s local showcase in ${zone}—tap Claim Deal if you want them.`,
      },
      Alerts: {
        title: `Local Utility & Road Advisory for ${zone} 🚨`,
        body: `Heads-up for ${zone} residents: plan a few extra minutes along the main road tonight.`,
      },
    };
    const chosen = templates[category];
    setTitle(chosen.title);
    setBody(chosen.body);
    showToast(`✨ AI polished ${category} signal for ${zone}`, 'success');
  };

  const canShare = Boolean(title.trim() || body.trim() || mediaItems.length);
  const publishMutation = useMutation({
    mutationFn: async () => {
      const safety = scanSignalBeforePublish({ title, body });
      if (!safety.safe) throw new Error(safety.reason || 'Blocked by content moderation');
      const scheduledAt = scheduleInHours > 0 ? Date.now() + scheduleInHours * 3600 * 1000 : null;
      return signalsRepository.create(
        {
          title:
            title.trim() || (body.trim().length <= 100 && body.trim()) || `${category} in ${zone}`,
          body: !title.trim() && body.trim().length <= 100 ? '' : body.trim(),
          zone,
          category,
          expiryHours,
          ctaLabel: ctaLabel.trim() || 'Join In',
          mediaItems,
          aspectRatio,
          shareToStory,
          scheduledAt,
          poll:
            includePoll && pollQuestion.trim()
              ? {
                  question: pollQuestion.trim(),
                  options: [pollOptA.trim(), pollOptB.trim()].filter(Boolean),
                }
              : null,
        },
        setProgress,
      );
    },
    onSuccess: (res) => {
      haptics.success();
      if (initialDraft?.id) deleteDraft(initialDraft.id);
      if (!res.signal.scheduledAt) useAppStore.getState().resetFeedFilters();
      for (const key of ['feed', 'profile-me', 'explore', 'explore-popular', 'radar-scan']) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
      void queryClient.invalidateQueries({ queryKey: ['stories'] });
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
      showToast(
        scheduleInHours > 0
          ? `Signal scheduled for +${scheduleInHours}h`
          : `Signal shared in ${zone}${res.pointsAwarded ? ` (+${res.pointsAwarded} PTS)` : ''}!`,
        'success',
      );
      if (res.signal.scheduledAt) navigation.goBack();
      else navigation.popTo('Home', { publishedId: res.signal.id });
    },
    onError: (err) => {
      haptics.error();
      showToast(errorMessage(err), 'error');
    },
  });

  const handleSaveDraft = () => {
    saveDraft({
      id: initialDraft?.id || `dr-${Date.now()}`,
      title,
      body,
      zone,
      category,
      expiryHours,
      ctaLabel,
      mediaItems,
      imageUrls: mediaItems.filter((item) => item.type !== 'video').map((item) => item.uri),
      videoUrl: mediaItems.find((item) => item.type === 'video')?.uri ?? null,
      aspectRatio,
      shareToStory,
      scheduledAt: scheduleInHours > 0 ? Date.now() + scheduleInHours * 3600 * 1000 : null,
      pollQuestion,
      pollOptions: [pollOptA, pollOptB],
      updatedAt: Date.now(),
    });
    haptics.success();
    showToast('Saved to drafts', 'success');
    navigation.goBack();
  };

  return (
    <Screen scroll={false}>
      {/* Sticky Top Bar */}
      <View style={[styles.topBar, { backgroundColor: t.panelSolid, borderBottomColor: t.border }]}>
        <View style={styles.topLeft}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={[styles.circleBtn, { backgroundColor: t.pill }]}
            accessibilityLabel="Back"
          >
            <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>‹</Text>
          </Pressable>
          <Text style={[styles.topTitle, { color: t.text }]}>New Signal</Text>
        </View>

        <View style={styles.topActions}>
          <Pressable onPress={() => navigation.navigate('Drafts')} style={styles.draftsLink}>
            <Text style={{ color: t.accent, fontSize: 13, fontWeight: '700' }}>Drafts</Text>
          </Pressable>
          <Pressable
            onPress={() => publishMutation.mutate()}
            disabled={!canShare || publishMutation.isPending}
          >
            <LinearGradient
              colors={['#6366F1', '#8B5CF6', '#06B6D4']}
              style={[styles.shareBtn, !canShare && { opacity: 0.45 }]}
            >
              <Text style={styles.shareBtnText}>
                {publishMutation.isPending
                  ? 'Posting…'
                  : scheduleInHours > 0
                    ? 'Schedule'
                    : 'Share'}
              </Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <LinearGradient
          colors={['#11152f', '#232153', '#12425b']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.stage,
            preview && {
              height: undefined,
              width: '100%',
              aspectRatio: aspectRatio === '1:1' ? 1 : 4 / 3,
              maxHeight: 440,
            },
          ]}
        >
          {preview?.type === 'video' ? (
            <VideoPlayer
              key={preview.uri}
              uri={preview.uri}
              controls="post"
              muted={false}
              style={StyleSheet.absoluteFill}
            />
          ) : preview ? (
            <Image
              source={{ uri: mediaUri(preview.uri) }}
              style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
              resizeMode="contain"
            />
          ) : (
            <Pressable accessibilityRole="button" onPress={pickMedia} style={styles.stageEmpty}>
              <Text style={styles.plusCircle}>＋</Text>
              <Text style={styles.stageTitle}>Add photos, videos or GIFs</Text>
              <Text style={styles.stageHint}>10 files · 128 MB each · 2 min per video</Text>
              <Text style={styles.stageHint}>Media is screened before posting</Text>
            </Pressable>
          )}
          {preview && (
            <View
              pointerEvents="none"
              style={[styles.stagePill, { position: 'absolute', left: 12, top: 12 }]}
            >
              <Text style={styles.stagePillText}>
                {preview.type.toUpperCase()} {selected + 1} / {mediaItems.length}
              </Text>
            </View>
          )}
        </LinearGradient>
        {preview && (
          <View style={{ backgroundColor: '#10172c', padding: 12, gap: 10 }}>
            {mediaItems.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {mediaItems.map((item, i) => (
                  <Pressable
                    key={i}
                    accessibilityLabel={'Preview ' + item.type + ' ' + (i + 1)}
                    onPress={() => setSelected(i)}
                    style={{
                      width: 58,
                      height: 54,
                      borderRadius: 12,
                      overflow: 'hidden',
                      borderWidth: 2,
                      borderColor: selected === i ? '#59dcf9' : '#444862',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#29274d',
                    }}
                  >
                    {item.type === 'video' ? (
                      <Text style={styles.stagePillText}>▶ {i + 1}</Text>
                    ) : (
                      <Image
                        source={{ uri: mediaUri(item.uri) }}
                        style={{ width: '100%', height: '100%' }}
                      />
                    )}
                  </Pressable>
                ))}
              </ScrollView>
            )}
            <View style={styles.stageToolbar}>
              {mediaItems.length < 10 && (
                <Pressable
                  disabled={publishMutation.isPending}
                  onPress={pickMedia}
                  style={styles.stagePill}
                >
                  <Text style={styles.stagePillText}>＋ Add media</Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => setAspectRatio((r) => (r === '1:1' ? '4:3' : '1:1'))}
                style={styles.stagePill}
              >
                <Text style={styles.stagePillText}>{aspectRatio}</Text>
              </Pressable>
              <Pressable
                disabled={publishMutation.isPending}
                onPress={() => {
                  setMediaItems(mediaItems.filter((_, i) => i !== selected));
                  setSelected(Math.max(0, Math.min(selected, mediaItems.length - 2)));
                }}
                style={styles.stagePill}
              >
                <Text style={[styles.stagePillText, { color: '#ffb6c8' }]}>Remove</Text>
              </Pressable>
            </View>
          </View>
        )}
        {publishMutation.isPending && (
          <Text accessibilityLiveRegion="polite" style={{ color: t.accent, padding: 12 }}>
            {progress || 'Preparing…'}
          </Text>
        )}
        {publishMutation.isError && (
          <Text accessibilityRole="alert" style={{ color: t.rose, padding: 12 }}>
            {errorMessage(publishMutation.error)}
          </Text>
        )}
        {/* Caption & Headline */}
        <View style={[styles.section, { borderBottomColor: t.border }]}>
          <View style={styles.captionRow}>
            <Avatar uri={user?.avatar} name={user?.name || 'You'} size={40} />
            <View style={styles.captionInputs}>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Post title — what is happening?"
                placeholderTextColor={t.textMuted}
                maxLength={100}
                style={[styles.titleInput, { color: t.text }]}
              />
              <TextInput
                value={body}
                onChangeText={setBody}
                placeholder="Description — share details, landmark, or timing…"
                placeholderTextColor={t.textMuted}
                multiline
                maxLength={360}
                style={[styles.bodyInput, { color: t.text }]}
              />
            </View>
          </View>
          <View style={styles.aiRow}>
            <Pressable onPress={aiPolish}>
              <LinearGradient colors={['#8B5CF6', '#EC4899']} style={styles.aiBtn}>
                <Text style={styles.aiBtnText}>✨ AI Polish Copy</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>

        {/* Locality */}
        <View style={[styles.section, { borderBottomColor: t.border }]}>
          <Text style={[styles.sectionLabel, { color: t.text }]}>📍 Locality · {zone}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {HYDERABAD_LOCALITIES.map((loc) => {
              const active = zone === loc.name;
              return (
                <Pressable
                  key={loc.id}
                  onPress={() => setZone(loc.name)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? t.accent : t.cardInner,
                      borderColor: active ? 'transparent' : t.border,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? '#FFFFFF' : t.textSecondary }]}>
                    {loc.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Category */}
        <View style={[styles.section, { borderBottomColor: t.border }]}>
          <Text style={[styles.sectionLabel, { color: t.text }]}>⚡ Signal Category</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {cats.map((c) => {
              const active = category === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => {
                    const catId = c.id as Exclude<SignalCategoryId, 'All'>;
                    setCategory(catId);
                    setCtaLabel(c.defaultCta);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? t.accent : t.cardInner,
                      borderColor: active ? 'transparent' : t.border,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? '#FFFFFF' : t.textSecondary }]}>
                    {c.icon} {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Expiry Duration */}
        <View style={[styles.inlineRow, { borderBottomColor: t.border }]}>
          <View>
            <Text style={[styles.sectionLabel, { color: t.text }]}>⏱ Signal Duration</Text>
            <Text style={{ color: t.textMuted, fontSize: 11.5 }}>
              Auto-expires after live window
            </Text>
          </View>
          <View style={styles.expRow}>
            {EXPIRY_HOUR_OPTIONS.map((hrs) => {
              const active = expiryHours === hrs;
              return (
                <Pressable
                  key={hrs}
                  onPress={() => setExpiryHours(hrs)}
                  style={[
                    styles.expChip,
                    { backgroundColor: active ? t.accent : t.cardInner, borderColor: t.border },
                  ]}
                >
                  <Text
                    style={{ color: active ? '#FFFFFF' : t.text, fontSize: 12, fontWeight: '700' }}
                  >
                    {hrs}h
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Schedule Post */}
        <View style={[styles.inlineRow, { borderBottomColor: t.border }]}>
          <View>
            <Text style={[styles.sectionLabel, { color: t.text }]}>🗓 Schedule Post</Text>
            <Text style={{ color: t.textMuted, fontSize: 11.5 }}>
              {scheduleInHours === 0 ? 'Publish immediately' : `Goes live in ${scheduleInHours}h`}
            </Text>
          </View>
          <View style={styles.expRow}>
            {[0, 1, 3, 6].map((hrs) => {
              const active = scheduleInHours === hrs;
              return (
                <Pressable
                  key={hrs}
                  onPress={() => setScheduleInHours(hrs)}
                  style={[
                    styles.expChip,
                    { backgroundColor: active ? t.violet : t.cardInner, borderColor: t.border },
                  ]}
                >
                  <Text
                    style={{ color: active ? '#FFFFFF' : t.text, fontSize: 12, fontWeight: '700' }}
                  >
                    {hrs === 0 ? 'Now' : `+${hrs}h`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Interactive Poll Toggle */}
        <View style={[styles.inlineRow, { borderBottomColor: t.border }]}>
          <View>
            <Text style={[styles.sectionLabel, { color: t.text }]}>📊 Add Neighborhood Poll</Text>
            <Text style={{ color: t.textMuted, fontSize: 11.5 }}>Let neighbors vote directly</Text>
          </View>
          <Switch
            value={includePoll}
            onValueChange={setIncludePoll}
            trackColor={{ true: t.accent }}
          />
        </View>

        {includePoll ? (
          <View
            style={[styles.pollEditor, { backgroundColor: t.cardInner, borderColor: t.border }]}
          >
            <TextInput
              value={pollQuestion}
              onChangeText={setPollQuestion}
              placeholder="Ask a quick question…"
              placeholderTextColor={t.textMuted}
              style={[
                styles.pollInput,
                { color: t.text, borderColor: t.border, backgroundColor: t.panelSolid },
              ]}
            />
            <TextInput
              value={pollOptA}
              onChangeText={setPollOptA}
              placeholder="Option 1"
              placeholderTextColor={t.textMuted}
              style={[
                styles.pollInput,
                { color: t.text, borderColor: t.border, backgroundColor: t.panelSolid },
              ]}
            />
            <TextInput
              value={pollOptB}
              onChangeText={setPollOptB}
              placeholder="Option 2"
              placeholderTextColor={t.textMuted}
              style={[
                styles.pollInput,
                { color: t.text, borderColor: t.border, backgroundColor: t.panelSolid },
              ]}
            />
          </View>
        ) : null}

        {/* Share to Story */}
        <View style={[styles.inlineRow, { borderBottomColor: t.border }]}>
          <View>
            <Text style={[styles.sectionLabel, { color: t.text }]}>
              ⭕ Also share to Your Story
            </Text>
            <Text style={{ color: t.textMuted, fontSize: 11.5 }}>
              Highlight in top neighbor strip
            </Text>
          </View>
          <Switch
            value={shareToStory}
            onValueChange={setShareToStory}
            trackColor={{ true: t.accent }}
          />
        </View>

        <View style={styles.draftActions}>
          <Button label="Save as Draft" variant="soft" onPress={handleSaveDraft} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    height: 58,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  circleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 16.5, fontWeight: '800' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  draftsLink: { paddingHorizontal: 6, paddingVertical: 6 },
  shareBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: radii.full },
  shareBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  scroll: { paddingBottom: 60 },
  stage: { height: 220, justifyContent: 'center', alignItems: 'center' },
  stageEmpty: { alignItems: 'center', gap: 6 },
  plusCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    color: '#FFFFFF',
    fontSize: 22,
    textAlign: 'center',
    lineHeight: 42,
  },
  stageTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  stageHint: { color: 'rgba(226,232,240,0.85)', fontSize: 12 },
  stageToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  stagePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: 'rgba(2, 6, 23, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  stagePillText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  section: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, gap: 10 },
  captionRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  captionInputs: { flex: 1, gap: 6 },
  titleInput: { fontSize: 15, fontWeight: '700', paddingVertical: 4 },
  bodyInput: { fontSize: 13.5, minHeight: 62, textAlignVertical: 'top' },
  aiRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  aiBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.full },
  aiBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  sectionLabel: { fontSize: 13.5, fontWeight: '700' },
  chips: { gap: 7 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.full, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: '700' },
  inlineRow: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  expRow: { flexDirection: 'row', gap: 6 },
  expChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.full, borderWidth: 1 },
  pollEditor: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 8,
  },
  pollInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  draftActions: { padding: 16 },
});
