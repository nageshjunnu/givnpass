import React, { useEffect, useState } from 'react';
import { Image, type ImageProps } from 'react-native';
import { api } from '../api/client';
import { mediaUri } from '../api/media';

// A scoped ticket is needed for private posts. Never put the session token in a video URL.
export function usePlaybackUri(uri: string) {
  const [grant, setGrant] = useState<{ source: string; url: string } | null>(null);
  const uploaded = uri.startsWith('/media/uploads/');
  useEffect(() => {
    if (!uploaded) return;
    let live = true;
    const refresh = async () => {
      try {
        const result = await api.get<{ url: string }>(
          '/media/access/' + encodeURIComponent(uri.slice('/media/uploads/'.length)),
        );
        if (live) setGrant({ source: uri, url: mediaUri(result.data.url) });
      } catch {
        if (live) setGrant({ source: uri, url: mediaUri(uri) });
      }
    };
    void refresh();
    const id = setInterval(refresh, 8 * 60 * 1000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [uploaded, uri]);
  return uploaded ? (grant?.source === uri ? grant.url : null) : mediaUri(uri);
}

export function PostImage({ uri, ...props }: Omit<ImageProps, 'source'> & { uri: string }) {
  const src = usePlaybackUri(uri);
  return <Image {...props} source={src ? { uri: src } : undefined} />;
}
