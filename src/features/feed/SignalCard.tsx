import { LinearGradient } from 'expo-linear-gradient';
import React, { memo } from 'react';
import { Pressable, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Avatar } from '../../components/Avatar';
import Animated, { FadeInDown, Easing, ZoomIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { MediaCarousel } from '../../components/MediaCarousel';
import { PollWidget } from '../../components/PollWidget';
import { useCountdown } from '../../hooks/useCountdown';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import type { SignalPost } from '../../types/domain';

interface SignalCardProps {
  desktop: boolean;
  reduced: boolean;
  index: number;
  post: SignalPost;
  currentUserId?: string;
  isVisibleVideo?: boolean;
  onPressAuthor: (userId: string) => void;
  onToggleFollow: (userId: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onConfirmCta: (postId: string) => void;
  onOpenComments: (post: SignalPost) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onReport: (postId: string) => void;
  onPressTag: (tag: string) => void;
}

function SignalCardInner({
  desktop,
  reduced,
  index,
  post,
  currentUserId,
  isVisibleVideo = false,
  onPressAuthor,
  onToggleFollow,
  onToggleLike,
  onToggleBookmark,
  onConfirmCta,
  onOpenComments,
  onVotePoll,
  onReport,
  onPressTag,
}: SignalCardProps) {
  const t = useTheme();
  const small = useWindowDimensions().width <= 360;
  const mutedVideos = useAppStore((s) => s.mutedVideos);
  const toggleMuteVideos = useAppStore((s) => s.toggleMuteVideos);
  const countdown = useCountdown(post.expiresAt);

  if (countdown.isExpired) return null;

  const isOwn = currentUserId === post.authorId;
  const authorName = post.author?.name || 'Hyderabad Neighbor';

  const handleShare = async () => {
    haptics.light();
    const url = `givnpass://signal/${post.id}`;
    await Share.share({
      title: post.title,
      message: `${post.title} — ${post.body}\n📍 ${post.zone} on GivNpass: ${url}`,
    });
  };

  return (
    <Animated.View
      testID="signal-card"
      entering={
        reduced
          ? undefined
          : FadeInDown.withInitialValues({ transform: [{ translateY: 10 }] })
              .duration(320)
              .delay(Math.min(index, 4) * 70)
              .easing(Easing.bezier(0.22, 1, 0.36, 1))
      }
      style={[
        desktop ? styles.card : styles.mobile,
        { backgroundColor: desktop ? t.panel : 'transparent', borderColor: t.border },
      ]}
    >
      {/* Card Header */}
      <View
        style={[
          styles.header,
          !desktop && { paddingHorizontal: 14, paddingBottom: 11, alignItems: 'center' },
        ]}
      >
        <Pressable onPress={() => onPressAuthor(post.authorId)} style={styles.authorLeft}>
          <Avatar
            uri={post.author?.avatar}
            name={authorName}
            size={desktop ? 42 : 39}
            radius={desktop ? 14 : 19.5}
          />
          <View style={styles.authorMeta}>
            <View style={styles.nameRow}>
              <Text numberOfLines={1} style={[styles.authorName, { color: t.text }]}>
                {authorName}
              </Text>
              {!isOwn ? (
                <Pressable
                  onPress={() => {
                    haptics.selection();
                    onToggleFollow(post.authorId);
                  }}
                  style={[
                    styles.followChip,
                    {
                      backgroundColor: post.isFollowingAuthor
                        ? 'rgba(16, 185, 129, 0.14)'
                        : t.indigoSoft,
                      borderColor: post.isFollowingAuthor
                        ? 'rgba(16, 185, 129, 0.35)'
                        : t.borderStrong,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.followText,
                      { color: post.isFollowingAuthor ? t.emerald : t.accent },
                    ]}
                  >
                    {post.isFollowingAuthor ? 'Following' : '+ Follow'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <Text style={[styles.zoneText, { color: t.cyan }]}>📍 {post.zone}</Text>
          </View>
        </Pressable>

        <View style={styles.badgeStack}>
          <View
            style={[
              styles.catBadge,
              { backgroundColor: t.indigoSoft, borderColor: t.borderStrong },
            ]}
          >
            <Text style={[styles.catBadgeText, { color: t.isDark ? '#A5B4FC' : '#4338CA' }]}>
              {post.category}
            </Text>
          </View>
          <View
            style={[
              styles.expiryBadge,
              {
                backgroundColor: countdown.isUrgent
                  ? 'rgba(225, 29, 72, 0.14)'
                  : 'rgba(245, 158, 11, 0.14)',
                borderColor: countdown.isUrgent
                  ? 'rgba(225, 29, 72, 0.36)'
                  : 'rgba(245, 158, 11, 0.3)',
              },
            ]}
          >
            <Text
              style={[
                styles.expiryText,
                { color: countdown.isUrgent ? t.rose : t.isDark ? '#FBBF24' : '#B45309' },
              ]}
            >
              {countdown.label}
            </Text>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.captionWrap,
          !desktop && { paddingHorizontal: 14, paddingTop: 9, paddingBottom: 11 },
        ]}
      >
        {desktop ? (
          <>
            <Text style={[styles.title, { color: t.text }]}>{post.title}</Text>
            {!!post.body && (
              <Text style={[styles.body, { color: t.textSecondary }]}>{post.body}</Text>
            )}
          </>
        ) : (
          <Text style={{ color: t.text, fontSize: 13, lineHeight: 19 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '800' }}>{post.title}</Text>
            {post.body ? '  ' + post.body : ''}
          </Text>
        )}
        {post.tags.length > 0 ? (
          <View style={styles.tagsRow}>
            {post.tags.map((tag) => (
              <Pressable key={tag} onPress={() => onPressTag(tag.replace(/^#/, ''))}>
                <Text style={[styles.tag, { color: t.accent }]}>{tag}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <MediaCarousel
        key={post.id}
        desktop={desktop}
        items={
          post.mediaItems?.length
            ? post.mediaItems
            : post.videoUrl
              ? [{ uri: post.videoUrl, type: 'video' }]
              : post.imageUrls.map((uri) => ({ uri, type: 'image' }))
        }
        shouldPlay={isVisibleVideo}
        muted={mutedVideos}
        onToggleMute={toggleMuteVideos}
      />
      {/* Optional Interactive Poll */}
      {post.poll ? (
        <View style={!desktop && { marginHorizontal: 14, marginTop: 10 }}>
          <PollWidget
            poll={post.poll}
            currentUserId={currentUserId}
            onVote={(optId) => onVotePoll(post.id, optId)}
          />
        </View>
      ) : null}

      {/* Actions Row */}
      <View
        style={[
          styles.actionsRow,
          small && { gap: 6 },
          {
            borderTopColor: t.border,
            borderTopWidth: desktop ? 1 : 0,
            paddingTop: desktop ? 9 : 11,
          },
        ]}
      >
        <View style={[styles.leftActions, small && { gap: 6 }]}>
          <Pressable
            accessibilityLabel={post.isLiked ? 'Unlike signal' : 'Like signal'}
            onPress={() => {
              haptics.light();
              onToggleLike(post.id);
            }}
            style={[
              styles.actBtn,
              small && { paddingHorizontal: 9 },

              {
                backgroundColor: post.isLiked ? 'rgba(244, 63, 94, 0.14)' : 'rgba(148,163,184,.14)',
              },
            ]}
          >
            <Animated.Text
              key={String(post.isLiked)}
              entering={post.isLiked && !reduced ? ZoomIn.duration(340) : undefined}
              style={styles.actEmoji}
            >
              {post.isLiked ? '❤️' : '🤍'}
            </Animated.Text>
            <Text style={[styles.actCount, { color: post.isLiked ? t.rose : t.text }]}>
              {post.likeCount}
            </Text>
          </Pressable>

          <Pressable
            accessibilityLabel="Comments"
            onPress={() => onOpenComments(post)}
            style={[styles.actBtn, small && { paddingHorizontal: 9 }]}
          >
            <Svg width={16} height={16} viewBox="0 0 24 24">
              <Path
                d="M21 11.5a8.5 8.5 0 0 1-12.5 7.6L3 21l1.9-5.5A8.5 8.5 0 1 1 21 11.5Z"
                stroke={t.text}
                strokeWidth={2}
                fill="none"
                strokeLinejoin="round"
              />
            </Svg>
            <Text style={[styles.actCount, { color: t.text }]}>{post.comments.length}</Text>
          </Pressable>

          <Pressable
            onPress={handleShare}
            style={[styles.actBtn, { width: 34, paddingHorizontal: 0, justifyContent: 'center' }]}
            accessibilityLabel="Share signal"
          >
            <Text style={[styles.actCount, { color: t.text, fontSize: 16 }]}>↗</Text>
          </Pressable>
        </View>
        <Pressable
          style={{ marginLeft: 'auto', maxWidth: '52%', flexShrink: 1 }}
          accessibilityLabel={post.isConfirmed ? 'Confirmed' : post.ctaLabel}
          onPress={() => {
            haptics.medium();
            onConfirmCta(post.id);
          }}
        >
          {post.isConfirmed ? (
            <View
              style={[
                styles.ctaConfirmed,
                {
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  borderColor: 'rgba(16, 185, 129, 0.35)',
                },
              ]}
            >
              <Text numberOfLines={1} style={[styles.ctaConfirmedText, { color: t.emerald }]}>
                ✓ Confirmed
              </Text>
            </View>
          ) : (
            <LinearGradient
              colors={['#7C3AED', '#4F46E5', '#06B6D4']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              locations={[0, 0.55, 1]}
              style={[styles.ctaPill, small && { paddingHorizontal: 11 }]}
            >
              <Text numberOfLines={1} style={styles.ctaText}>
                {post.ctaLabel || 'Join In'} ›
              </Text>
            </LinearGradient>
          )}
        </Pressable>
      </View>

      <View style={{ marginHorizontal: desktop ? 0 : 14, paddingTop: 8, gap: 7 }}>
        <View style={styles.footerRow}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: t.text }}>
            {post.likeCount.toLocaleString()} likes · {post.category} signal
          </Text>
          <Pressable
            hitSlop={6}
            accessibilityLabel="Bookmark signal"
            accessibilityState={{ selected: post.isBookmarked }}
            onPress={() => {
              haptics.selection();
              onToggleBookmark(post.id);
            }}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24">
              <Path
                d="M5 3h14v18l-7-5-7 5z"
                fill={post.isBookmarked ? t.accent : 'none'}
                stroke={post.isBookmarked ? t.accent : t.textSecondary}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        </View>
        <View style={styles.footerRow}>
          <Text style={[styles.footerMeta, { color: t.textMuted, flex: 1 }]}>
            Active in {post.zone} · {countdown.label}
          </Text>
          <Pressable hitSlop={5} onPress={() => onReport(post.id)}>
            <Text style={[styles.reportText, { color: t.textMuted }]}>Report</Text>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

export const SignalCard = memo(SignalCardInner);

const styles = StyleSheet.create({
  card: {
    padding: 15,
    borderRadius: 22,
    borderWidth: 1,
    gap: 11,
    marginBottom: 14,
    boxShadow: '0 14px 32px -12px rgba(15,23,42,0.12)',
  },
  mobile: { paddingTop: 13, paddingBottom: 17, borderBottomWidth: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  authorLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  authorMeta: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  authorName: { flexShrink: 1, fontSize: 14, fontWeight: '700' },
  followChip: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  followText: { fontSize: 11, fontWeight: '700' },
  zoneText: { fontSize: 11.5, fontWeight: '600' },
  badgeStack: { alignItems: 'flex-end', gap: 4 },
  catBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  catBadgeText: { fontSize: 11, fontWeight: '700' },
  expiryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  expiryText: { fontSize: 10.5, fontWeight: '700' },
  captionWrap: { gap: 5 },
  title: { fontSize: 15.5, fontWeight: '800', lineHeight: 21 },
  body: { fontSize: 13.5, lineHeight: 19.5 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  tag: { fontSize: 12, fontWeight: '700' },
  actionsRow: {
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  leftActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actBtn: {
    backgroundColor: 'rgba(148,163,184,.14)',
    height: 34,
    paddingHorizontal: 11,
    borderRadius: radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actEmoji: { fontSize: 15 },
  actCount: { fontSize: 12.5, fontWeight: '700' },
  ctaPill: {
    borderBottomLeftRadius: 8,
    boxShadow: '0 6px 14px -6px rgba(79,70,229,.6)',
    height: 34,
    paddingHorizontal: 14,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  ctaConfirmed: {
    borderBottomLeftRadius: 8,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaConfirmedText: { fontSize: 12, fontWeight: '800' },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerMeta: { fontSize: 11.5, fontWeight: '500' },
  reportText: { fontSize: 11.5, fontWeight: '600' },
});
