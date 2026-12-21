import { Platform } from 'react-native';
import { env } from '../config/env';
import { api } from './client';
import type { PostMedia } from '../types/domain';

export const MAX_POST_BYTES = 128 * 1024 * 1024;
export function mediaUri(uri: string) {
  return uri.startsWith('/media/') ? env.apiUrl.replace(/\/$/, '') + uri : uri;
}
export async function uploadMedia(item: PostMedia): Promise<PostMedia> {
  if (/^\/media\/(samples|uploads)\//.test(item.uri)) return item;
  const form = new FormData();
  if (Platform.OS === 'web' || item.uri.startsWith('data:')) {
    if (!/^(blob:|data:)/.test(item.uri)) throw new Error('Please select a local file.');
    let file: Blob;
    try {
      file = await (await fetch(item.uri)).blob();
    } catch {
      throw new Error('Attachment unavailable. Select the file again.');
    }
    if (!file.size || file.size > MAX_POST_BYTES)
      throw new Error('Choose a non-empty file up to 128 MB.');
    form.append('file', file, 'attachment');
  } else {
    if (!/^(file|content):/.test(item.uri))
      throw new Error('Select a photo or video on your device.');
    // React Native streams the picker URI without first copying the video into JS memory.
    form.append('file', {
      uri: item.uri,
      name: 'attachment',
      type: 'application/octet-stream',
    } as unknown as Blob);
  }
  const result = await api.post<{ url: string; type: PostMedia['type'] }>('/media', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 420000,
  });
  if (!result.data.type || !result.data.url)
    throw new Error('This server does not support screened uploads. Restart the API.');
  return { uri: result.data.url, type: result.data.type };
}
