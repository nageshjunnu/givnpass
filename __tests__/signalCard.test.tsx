import '@testing-library/jest-native/extend-expect';
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { Image } from 'react-native';
import { SignalCard } from '../src/features/feed/SignalCard';
import type { SignalPost } from '../src/types/domain';

jest.mock('../src/services/haptics/hapticService', () => ({
  haptics: { light: jest.fn(), medium: jest.fn(), selection: jest.fn() },
}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: jest.requireActual('react-native').Animated,
}));
jest.mock('../src/components/VideoPlayer', () => ({ VideoPlayer: () => null }));

const post = {
  id: 'test',
  authorId: 'author',
  zone: 'Madhapur',
  category: 'Food',
  title: 'Coffee',
  body: 'Morning coffee',
  tags: ['#Coffee'],
  imageUrls: ['a.jpg', 'b.jpg'],
  likeCount: 2,
  comments: [],
  expiresAt: Date.now() + 3600000,
  ctaLabel: 'Join In',
} as unknown as SignalPost;

test.each([true, false])('post media fits the card and actions work (desktop %s)', (desktop) => {
  const like = jest.fn(),
    bookmark = jest.fn(),
    comments = jest.fn(),
    confirm = jest.fn();
  const screen = render(
    <SignalCard
      desktop={desktop}
      reduced
      index={0}
      post={post}
      onPressAuthor={jest.fn()}
      onToggleFollow={jest.fn()}
      onToggleLike={like}
      onToggleBookmark={bookmark}
      onConfirmCta={confirm}
      onOpenComments={comments}
      onVotePoll={jest.fn()}
      onReport={jest.fn()}
      onPressTag={jest.fn()}
    />,
  );
  const media = screen.getByTestId('post-media');
  expect(media).toHaveStyle({ borderRadius: desktop ? 16 : 0 });
  expect(screen.getByTestId('signal-card')).toHaveStyle(
    desktop ? { borderRadius: 22, padding: 15 } : { paddingTop: 13, paddingBottom: 17 },
  );
  fireEvent(media, 'layout', { nativeEvent: { layout: { width: desktop ? 542 : 390 } } });
  expect(screen.UNSAFE_getAllByType(Image)[0]).toHaveStyle(
    desktop ? { width: 540, height: 520 } : { width: 390, height: 449 },
  );
  for (const label of ['Like signal', 'Comments', 'Bookmark signal', 'Join In'])
    fireEvent.press(screen.getByLabelText(label));
  expect(like).toHaveBeenCalledWith(post.id);
  expect(bookmark).toHaveBeenCalledWith(post.id);
  expect(comments).toHaveBeenCalledWith(post);
  expect(confirm).toHaveBeenCalledWith(post.id);
});
