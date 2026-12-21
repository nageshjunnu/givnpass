import { useIsFocused } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FlashList, ViewToken } from '@shopify/flash-list';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View, useWindowDimensions } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { DockTab, FloatingDock } from '../../components/FloatingDock';
import { Screen } from '../../components/Screen';
import { FeedSkeleton } from '../../components/SkeletonLoader';
import { TopHeader } from '../../components/TopHeader';
import { useTranslation } from '../../localization/i18n';
import type { MainStackParamList } from '../../navigation/types';
import { socketService } from '../../services/socket/socketService';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { SignalPost, StoryGroup } from '../../types/domain';
import { exploreRepository } from '../explore/exploreRepository';
import { LocationModal } from '../explore/LocationModal';
import { SearchModal } from '../explore/SearchModal';
import { messagingRepository } from '../messaging/messagingRepository';
import { ReportModal } from '../moderation/ReportModal';
import { notificationsRepository } from '../notifications/notificationsRepository';
import { NeighborProfileModal } from '../profile/NeighborProfileModal';
import { CommentsSheet } from './CommentsSheet';
import { FeedFilters } from './FeedFilters';
import { feedRepository } from './feedRepository';
import { SignalCard } from './SignalCard';
import { StoriesRow } from './StoriesRow';
import { StoryViewerModal } from './StoryViewerModal';
import { SuggestedSections } from './SuggestedSections';

export function HomeScreen({
  route,
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'Home'>) {
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const desktop = width >= 1024;
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const { t: tr } = useTranslation();
  const currentUser = useAuthStore((s) => s.user);
  const {
    selectedZone,
    feedMode,
    sortBy,
    category,
    searchQuery,
    setSearchQuery,
    resetFeedFilters,
    showToast,
  } = useAppStore();

  const [storyViewerOpen, setStoryViewerOpen] = useState(false);
  const [storyStartIdx, setStoryStartIdx] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [commentPost, setCommentPost] = useState<SignalPost | null>(null);
  const [reportSignalId, setReportSignalId] = useState<string | null>(null);
  const [neighborProfileId, setNeighborProfileId] = useState<string | null>(null);
  const [visibleVideoId, setVisibleVideoId] = useState<string | null>(null);

  const feedKey = ['feed', selectedZone, category, feedMode, sortBy, searchQuery] as const;

  const feedQuery = useInfiniteQuery({
    queryKey: feedKey,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      feedRepository.getFeed({
        locality: selectedZone,
        category,
        mode: feedMode,
        sort: sortBy,
        q: searchQuery,
        page: pageParam,
      }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });

  const storiesQuery = useQuery({
    queryKey: ['stories'],
    queryFn: feedRepository.getStories,
  });

  const exploreQuery = useQuery({
    queryKey: ['explore-popular', selectedZone],
    queryFn: () => exploreRepository.getExplore({ locality: selectedZone }),
  });

  const threadsQuery = useQuery({
    queryKey: ['threads'],
    queryFn: messagingRepository.getThreads,
  });

  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsRepository.list,
  });

  useEffect(() => {
    const socket = socketService.getSocket();
    if (!socket) return;
    const onNewSignal = () => {
      void queryClient.invalidateQueries({ queryKey: ['feed'] });
      void queryClient.invalidateQueries({ queryKey: ['stories'] });
    };
    socket.on('signal:new', onNewSignal);
    return () => {
      socket.off('signal:new', onNewSignal);
    };
  }, [queryClient]);

  const posts = useMemo(
    () => feedQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [feedQuery.data],
  );

  const unreadMessages = useMemo(
    () => (threadsQuery.data?.threads || []).reduce((sum, th) => sum + th.unreadCount, 0),
    [threadsQuery.data],
  );

  const unreadNotifications = notificationsQuery.data?.unreadCount ?? 0;

  const handleToggleLike = useCallback(
    async (postId: string) => {
      try {
        await feedRepository.toggleLike(postId);
        void queryClient.invalidateQueries({ queryKey: ['feed'] });
      } catch {
        showToast('Could not update like', 'error');
      }
    },
    [queryClient, showToast],
  );

  const handleToggleBookmark = useCallback(
    async (postId: string) => {
      try {
        const res = await feedRepository.toggleBookmark(postId);
        showToast(res.isBookmarked ? 'Saved to bookmarks' : 'Removed from bookmarks');
        void queryClient.invalidateQueries({ queryKey: ['feed'] });
      } catch {
        showToast('Could not save bookmark', 'error');
      }
    },
    [queryClient, showToast],
  );

  const handleConfirmCta = useCallback(
    async (postId: string) => {
      try {
        const res = await feedRepository.confirmSignal(postId);
        showToast(
          res.isConfirmed
            ? `Confirmed!${res.pointsAwarded ? ` +${res.pointsAwarded} PTS` : ''}`
            : 'RSVP cancelled',
          res.isConfirmed ? 'success' : 'default',
        );
        void queryClient.invalidateQueries({ queryKey: ['feed'] });
        void queryClient.invalidateQueries({ queryKey: ['wallet'] });
      } catch {
        showToast('Could not confirm action', 'error');
      }
    },
    [queryClient, showToast],
  );

  const handleToggleFollow = useCallback(
    async (userId: string) => {
      try {
        const res = await feedRepository.toggleFollow(userId);
        showToast(res.isFollowing ? 'Following neighbor' : 'Unfollowed');
        void queryClient.invalidateQueries({ queryKey: ['feed'] });
        void queryClient.invalidateQueries({ queryKey: ['explore-popular'] });
      } catch {
        showToast('Could not update follow', 'error');
      }
    },
    [queryClient, showToast],
  );

  const handleVotePoll = useCallback(
    async (postId: string, optionId: string) => {
      try {
        await feedRepository.votePoll(postId, optionId);
        void queryClient.invalidateQueries({ queryKey: ['feed'] });
      } catch {
        showToast('Could not record vote', 'error');
      }
    },
    [queryClient, showToast],
  );

  const handleDockSelect = (tab: DockTab) => {
    if (tab === 'profile') navigation.navigate('Profile');
    else if (tab === 'messages') navigation.navigate('Messages');
    else if (tab === 'create') navigation.navigate('CreateSignal', { shareToStory: false });
    else if (tab === 'explore') navigation.navigate('Explore');
    else if (tab === 'search') setSearchOpen(true);
  };

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: Array<ViewToken<SignalPost>> }) => {
      const videoItem = viewableItems.find(
        (v) => v.isViewable && (v.item as SignalPost | undefined)?.videoUrl,
      );
      setVisibleVideoId(videoItem ? (videoItem.item as SignalPost).id : null);
    },
    [],
  );

  const headerComponent = (
    <View style={styles.listHeader}>
      <StoriesRow
        stories={storiesQuery.data ?? []}
        onCreateStory={() => navigation.navigate('CreateSignal', { shareToStory: true })}
        onOpenStory={(idx) => {
          setStoryStartIdx(idx);
          setStoryViewerOpen(true);
        }}
      />
      <FeedFilters />
      {feedQuery.isLoading ? <FeedSkeleton /> : null}
      {feedQuery.isError && posts.length === 0 ? (
        <ErrorState
          message="Could not reach the local server. Showing cached data if available."
          onRetry={() => void feedQuery.refetch()}
        />
      ) : null}
    </View>
  );

  const footerComponent = (
    <View style={styles.listFooter}>
      {!feedQuery.isLoading && posts.length === 0 && !feedQuery.isError ? (
        <EmptyState
          title={tr('noSignals')}
          subtitle="Clear your search or broadcast a new local update."
          actionLabel="Reset Filters"
          onAction={resetFeedFilters}
        />
      ) : null}

      <SuggestedSections
        signals={posts}
        accounts={exploreQuery.data?.popularAccounts ?? []}
        onPressSignal={(sig) => setCommentPost(sig)}
        onSeeAllSignals={() => navigation.navigate('Explore')}
        onPressAccount={(uid) => setNeighborProfileId(uid)}
        onToggleFollow={handleToggleFollow}
      />
    </View>
  );

  return (
    <Screen scroll={false} contentStyle={styles.screenRoot}>
      <TopHeader
        onBrandPress={() => {
          resetFeedFilters();
          showToast('Welcome to GivNpass · Hyderabad');
        }}
        onRadarPress={() => navigation.navigate('Radar')}
        onNotificationsPress={() => navigation.navigate('Notifications')}
        onLocationPress={() => setLocationOpen(true)}
        unreadNotifications={unreadNotifications}
      />

      <View style={[styles.column, desktop && { maxWidth: Math.min(1180, width) - 608 }]}>
        <FlashList
          key={route.params?.publishedId}
          data={feedQuery.isLoading ? [] : posts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.flashContent}
          ListHeaderComponent={headerComponent}
          ListFooterComponent={footerComponent}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 55 }}
          onEndReached={() => {
            if (feedQuery.hasNextPage && !feedQuery.isFetchingNextPage) {
              void feedQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={feedQuery.isRefetching && !feedQuery.isLoading}
              onRefresh={() => {
                void feedQuery.refetch();
                void storiesQuery.refetch();
              }}
            />
          }
          renderItem={({ item, index }) => (
            <SignalCard
              desktop={desktop}
              reduced={reduced}
              index={index}
              post={item}
              currentUserId={currentUser?.id}
              isVisibleVideo={focused && !storyViewerOpen && visibleVideoId === item.id}
              onPressAuthor={(uid) => setNeighborProfileId(uid)}
              onToggleFollow={handleToggleFollow}
              onToggleLike={handleToggleLike}
              onToggleBookmark={handleToggleBookmark}
              onConfirmCta={handleConfirmCta}
              onOpenComments={(p) => setCommentPost(p)}
              onVotePoll={handleVotePoll}
              onReport={(pid) => setReportSignalId(pid)}
              onPressTag={(tag) => setSearchQuery(tag)}
            />
          )}
        />
      </View>
      <FloatingDock activeTab="feed" unreadMessages={unreadMessages} onSelect={handleDockSelect} />

      <StoryViewerModal
        visible={storyViewerOpen}
        stories={storiesQuery.data ?? []}
        initialIndex={storyStartIdx}
        onClose={() => setStoryViewerOpen(false)}
        onStorySeen={(id) => {
          queryClient.setQueryData<StoryGroup[]>(['stories'], (prev) =>
            (prev || []).map((st) => (st.id === id ? { ...st, seen: true } : st)),
          );
        }}
      />

      <CommentsSheet
        visible={Boolean(commentPost)}
        comments={
          posts.find((p) => p.id === commentPost?.id)?.comments ?? commentPost?.comments ?? []
        }
        onClose={() => setCommentPost(null)}
        onSubmit={async (text, parentId) => {
          if (!commentPost) return;
          const res = await feedRepository.addComment(commentPost.id, text, parentId);
          showToast(
            `Reply posted${res.pointsAwarded ? ` (+${res.pointsAwarded} PTS)` : ''}`,
            'success',
          );
          await queryClient.invalidateQueries({ queryKey: ['feed'] });
        }}
      />

      <SearchModal
        visible={searchOpen}
        onClose={() => setSearchOpen(false)}
        onApplyToFeed={(q) => {
          setSearchQuery(q);
          setSearchOpen(false);
        }}
      />

      <LocationModal visible={locationOpen} onClose={() => setLocationOpen(false)} />

      <ReportModal
        visible={Boolean(reportSignalId)}
        signalId={reportSignalId}
        onClose={() => setReportSignalId(null)}
      />

      <NeighborProfileModal
        userId={neighborProfileId}
        onClose={() => setNeighborProfileId(null)}
        onMessageUser={(uid) => {
          setNeighborProfileId(null);
          navigation.navigate('Messages', { openUserId: uid });
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenRoot: { flex: 1 },
  column: { flex: 1, width: '100%', alignSelf: 'center' },
  flashContent: { paddingTop: 8, paddingBottom: 120 },
  listHeader: { paddingHorizontal: 14, gap: 10, marginBottom: 10 },
  listFooter: { paddingHorizontal: 14, paddingBottom: 30 },
});
