import type { SignalPost, StoryGroup } from '../../types/domain';

const labels: Record<string, string> = {
  'sample-pravallika': 'Garden walk',
  'sample-taraka': 'Coffee & croissants',
  'sample-arjun': 'Morning dog walk',
  'sample-divya': 'Acoustic night',
  'sample-rohit': 'Pizza night',
  'sample-annabatula': 'Night photography',
};

export function sampleStories(
  posts: SignalPost[],
  stories: StoryGroup[],
  now = Date.now(),
): StoryGroup[] {
  const authors = new Set(stories.map((s) => s.authorId));
  return posts
    .filter(
      (p) =>
        Object.hasOwn(labels, p.id) &&
        p.author &&
        !authors.has(p.authorId) &&
        p.expiresAt > now &&
        p.createdAt <= now,
    )
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((post): StoryGroup => {
      const minutes = Math.floor((now - post.createdAt) / 60000);
      const timeLabel =
        minutes < 1
          ? 'Just now'
          : minutes < 60
            ? minutes + 'm ago'
            : minutes < 1440
              ? Math.floor(minutes / 60) + 'h ago'
              : Math.floor(minutes / 1440) + 'd ago';
      return {
        id: 'preview-' + post.id,
        preview: true,
        authorId: post.authorId,
        author: post.author,
        zone: post.zone,
        expiresAt: post.expiresAt,
        seen: false,
        slides: (post.imageUrls.length ? post.imageUrls : [undefined]).map((imageUrl, index) => ({
          id: post.id + '-' + index,
          tag: labels[post.id],
          caption: index === 0 ? post.title : post.body,
          timeLabel,
          palette: ['#172554', '#4F46E5', '#0891B2'],
          imageUrl,
          videoUrl: post.videoUrl,
        })),
      };
    });
}
