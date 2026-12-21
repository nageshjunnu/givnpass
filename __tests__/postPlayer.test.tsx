import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { VideoPlayer } from '../src/components/VideoPlayer';

const mockPlayer = {
  play: jest.fn(),
  pause: jest.fn(),
  replay: jest.fn(),
  duration: 65,
  currentTime: 0,
  playing: false,
  muted: true,
  status: 'readyToPlay',
};
jest.mock('expo-video', () => ({
  useVideoPlayer: () => mockPlayer,
  VideoView: jest.requireActual('react-native').View,
}));
jest.mock('expo', () => ({
  ...jest.requireActual('expo'),
  useEvent: (_: unknown, event: string, value: unknown) =>
    event === 'timeUpdate' ? { currentTime: 5 } : value,
}));

test('post controls show duration, play, pause, seek and unmute', () => {
  const view = <VideoPlayer uri="file:///sample.mp4" controls="post" />;
  const screen = render(view);
  expect(screen.getByText('0:05 / 1:05')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Play video'));
  expect(mockPlayer.play).toHaveBeenCalled();
  fireEvent.press(screen.getByLabelText('Unmute video'));
  expect(mockPlayer.muted).toBe(false);
  const track = screen.getByLabelText('Seek video');
  fireEvent(track, 'layout', { nativeEvent: { layout: { width: 200 } } });
  fireEvent.press(track, { nativeEvent: { locationX: 100 } });
  expect(mockPlayer.currentTime).toBe(32.5);
  mockPlayer.playing = true;
  mockPlayer.pause.mockClear();
  screen.rerender(React.cloneElement(view, { shouldPlay: true }));
  fireEvent.press(screen.getByLabelText('Pause video'));
  expect(mockPlayer.pause).toHaveBeenCalled();
});
