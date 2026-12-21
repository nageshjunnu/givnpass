import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MessagesScreen } from '../src/features/messaging/MessagesScreen';
import { ChatThreadScreen } from '../src/features/messaging/ChatThreadScreen';
import { ProfileScreen } from '../src/features/profile/ProfileScreen';

jest.mock('../src/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
jest.mock('../src/services/socket/socketService', () => ({
  socketService: { getSocket: () => null, joinThread: jest.fn(), emitTyping: jest.fn() },
}));
jest.mock('../src/components/VideoPlayer', () => ({ VideoPlayer: () => null }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: jest.requireActual('react-native').View,
}));

const neighbor = { id: 'neighbor', name: 'Anjali', zone: 'Madhapur', username: 'anjali' };
const thread = { id: 'd1', type: 'direct', participants: [neighbor], messages: [], unreadCount: 1 };
function mount(
  Screen: typeof MessagesScreen | typeof ChatThreadScreen | typeof ProfileScreen,
  params = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(['threads'], {
    threads: [thread, { ...thread, type: 'group', id: 'g1', title: 'Cyclists', unreadCount: 0 }],
    activeNeighbors: [],
  });
  client.setQueryData(['thread', 'd1'], { thread });
  client.setQueryData(['neighbor-profile', 'neighbor'], { user: neighbor, signals: [] });
  const navigation = { push: jest.fn(), navigate: jest.fn(), goBack: jest.fn() };
  const screen = render(
    <QueryClientProvider client={client}>
      <Screen route={{ params } as never} navigation={navigation as never} />
    </QueryClientProvider>,
  );
  return { screen, navigation };
}

test('filters switch between groups and unread chats', () => {
  const { screen } = mount(MessagesScreen);
  fireEvent.press(screen.getByText('Groups 1'));
  expect(screen.getByText(/Cyclists/)).toBeTruthy();
  expect(screen.queryByText('Anjali')).toBeNull();
  fireEvent.press(screen.getByText('Unread 1'));
  expect(screen.getByText('Anjali')).toBeTruthy();
  expect(screen.queryByText(/Cyclists/)).toBeNull();
});

test('chat opens the other participant profile and exposes send only for a draft', () => {
  const { screen, navigation } = mount(ChatThreadScreen, { threadId: 'd1' });
  fireEvent.press(screen.getByLabelText('View neighbor profile'));
  expect(navigation.push).toHaveBeenCalledWith('Profile', { neighborId: 'neighbor' });
  expect(screen.queryByLabelText('Send message')).toBeNull();
  fireEvent.changeText(screen.getByPlaceholderText('Message…'), 'Hi');
  expect(screen.getByLabelText('Send message')).toBeTruthy();
});

test('neighbor profile keeps personal settings private', () => {
  const { screen } = mount(ProfileScreen, { neighborId: 'neighbor' });
  expect(screen.getByText('Follow')).toBeTruthy();
  expect(screen.queryByText('Log out')).toBeNull();
  expect(screen.queryByText('Delete Account')).toBeNull();
});
jest.mock('../src/components/Button', () => ({
  Button: ({ label }: { label: string }) =>
    jest.requireActual('react').createElement(jest.requireActual('react-native').Text, null, label),
}));
