import { useEvent } from 'expo';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { usePlaybackUri } from './PostImage';

interface VideoPlayerProps {
  uri: string;
  shouldPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  style?: StyleProp<ViewStyle>;
  controls?: 'native' | 'post' | 'none';
  onToggleMute?: () => void;
}

function clock(seconds: number) {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

const paths = {
  play: 'M6 3L21 12 6 21Z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  sound: 'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
  silent: 'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15',
  expand: 'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15',
};
function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  const solid = name === 'play' || name === 'pause';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill={solid ? 'white' : 'none'}
        stroke="white"
        strokeWidth={solid ? 1 : 1.8}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function VideoPlayer({
  uri,
  shouldPlay = false,
  muted = true,
  loop = true,
  style,
  controls = 'native',
  onToggleMute,
}: VideoPlayerProps) {
  const ref = useRef<VideoView>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [localMuted, setLocalMuted] = useState(muted);
  const [track, setTrack] = useState(0);
  const [revealed, setRevealed] = useState(true);
  const [failure, setFailure] = useState(false);
  const custom = controls === 'post';
  const silent = onToggleMute ? muted : localMuted;
  const source = usePlaybackUri(uri);
  const player = useVideoPlayer(source, (p) => {
    p.loop = loop;
    p.muted = silent;
    if (custom) p.timeUpdateEventInterval = 0.25;
  });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const time = useEvent(player, 'timeUpdate');
  const position = time?.currentTime ?? 0;
  const duration = Number.isFinite(player.duration) ? player.duration : 0;
  const progress = duration > 0 ? Math.min(1, Math.max(0, position / duration)) : 0;
  useEffect(() => {
    player.muted = silent;
  }, [player, silent]);
  useEffect(() => {
    if (source && shouldPlay) player.play();
    else player.pause();
  }, [player, shouldPlay, source]);
  useEffect(() => {
    if (!isPlaying || !revealed) return;
    const timer = setTimeout(() => setRevealed(false), 2600);
    return () => clearTimeout(timer);
  }, [isPlaying, revealed]);
  const toggle = () => {
    if (isPlaying) player.pause();
    else if (duration && player.currentTime >= duration - 0.05) player.replay();
    else player.play();
    setRevealed(true);
  };
  const visible = !isPlaying || revealed;
  return (
    <View style={[styles.frame, style]}>
      <VideoView
        ref={ref}
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        playsInline
        nativeControls={controls === 'native' || fullscreen}
        fullscreenOptions={{ enable: true }}
        onFullscreenEnter={() => setFullscreen(true)}
        onFullscreenExit={() => setFullscreen(false)}
      />
      {custom &&
        !fullscreen &&
        (status === 'error' ? (
          <View style={styles.center}>
            <Text style={styles.notice}>
              Preview unavailable. Supported clips are converted when shared.
            </Text>
          </View>
        ) : (
          <>
            <Pressable
              accessibilityLabel={
                visible ? (isPlaying ? 'Pause video' : 'Play video') : 'Show controls'
              }
              accessibilityRole="button"
              style={styles.center}
              onPress={() => (visible ? toggle() : setRevealed(true))}
            >
              {status === 'loading' ? (
                <ActivityIndicator size="large" color="white" />
              ) : (
                visible && (
                  <LinearGradient
                    colors={['#8579ff', '#5145e9', '#12b9d6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.play}
                  >
                    <Icon name={isPlaying ? 'pause' : 'play'} size={26} />
                  </LinearGradient>
                )
              )}
            </Pressable>
            {visible && (
              <LinearGradient colors={['transparent', 'rgba(3,7,25,.88)']} style={styles.bar}>
                <Text style={styles.time}>
                  {clock(position)} / {clock(duration)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Seek video"
                  style={styles.seek}
                  onLayout={(e) => setTrack(e.nativeEvent.layout.width)}
                  onPress={(e) => {
                    if (duration > 0 && track > 0)
                      player.currentTime =
                        duration * Math.max(0, Math.min(1, e.nativeEvent.locationX / track));
                  }}
                >
                  <View pointerEvents="none" style={styles.rail}>
                    <LinearGradient
                      colors={['#9081ff', '#28dbf3']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.fill, { width: `${progress * 100}%` }]}
                    >
                      <View style={styles.thumb} />
                    </LinearGradient>
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={silent ? 'Unmute video' : 'Mute video'}
                  style={styles.control}
                  onPress={() => (onToggleMute ? onToggleMute() : setLocalMuted(!silent))}
                >
                  <Icon name={silent ? 'silent' : 'sound'} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Full screen"
                  style={styles.control}
                  onPress={async () => {
                    try {
                      await ref.current?.enterFullscreen();
                    } catch {
                      setFailure(true);
                    }
                  }}
                >
                  <Icon name="expand" />
                </Pressable>
              </LinearGradient>
            )}
            {!visible && (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  width: `${progress * 100}%`,
                  height: 3,
                  backgroundColor: '#27cdf6',
                }}
              />
            )}
            {failure && visible && (
              <Text style={[styles.notice, { position: 'absolute', top: 14 }]}>
                Full screen unavailable
              </Text>
            )}
          </>
        ))}
    </View>
  );
}
const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: '#070b16', alignItems: 'center' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  play: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#ffffffaa',
    boxShadow: '0 6px 22px #15123766',
  },
  bar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 24,
    paddingBottom: 7,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  time: { fontVariant: ['tabular-nums'], color: 'white', fontWeight: '600', fontSize: 11 },
  seek: { flex: 1, justifyContent: 'center', height: 40, paddingHorizontal: 2 },
  rail: { backgroundColor: '#ffffff55', height: 4, borderRadius: 4 },
  fill: { height: 4, borderRadius: 4, justifyContent: 'center' },
  thumb: {
    position: 'absolute',
    right: -5,
    width: 10,
    height: 10,
    backgroundColor: 'white',
    borderRadius: 5,
  },
  control: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff1c',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notice: {
    color: 'white',
    backgroundColor: '#10172ad9',
    padding: 12,
    borderRadius: 12,
    fontSize: 13,
    textAlign: 'center',
  },
});
