// Run with the local API stopped so its in-memory snapshot cannot overwrite the new rows.
const db = require('./db');
const now = Date.now();
const rows = [
  [
    'pravallika',
    'Events',
    'garden.mp4',
    'A tiny visitor on my morning walk',
    'Spent ten minutes trying to get this close-up without shaking my phone. Anyone else into macro videos?',
    'Join the walk',
  ],
  [
    'taraka',
    'Food',
    'coffee.jpg bakery.jpg',
    'Two good reasons to get up early ☕',
    'Coffee first, then a warm croissant. Swipe for the pastry! Where do you go for breakfast in Banjara Hills?',
    'Share a spot',
  ],
  [
    'arjun',
    'Help',
    'dogs.jpg',
    'Any other early morning dog walkers?',
    'These two have decided 6:30 is the perfect time to run. Looking for a quiet route away from the main road.',
    'Suggest a route',
  ],
  [
    'divya',
    'Events',
    'music.jpg',
    'Acoustic night, no backing tracks',
    'My favorite part was when the room sang the last chorus together. Who should we invite to the next open mic?',
    'Suggest an artist',
  ],
  [
    'rohit',
    'Food',
    'pizza.jpg',
    'Friday pizza experiment 🍕',
    'Left the dough in the fridge overnight this time. Finally got those bubbles at the edges! Happy to share the recipe.',
    'Ask for recipe',
  ],
  [
    'annabatula',
    'Events',
    'stars.jpg',
    'From my last trip out of the city',
    'Trying to get a few people together in Hitech City to compare night photography settings. Bring a favorite shot, even if it’s from your phone.',
    'Join the group',
  ],
];
const posts = rows.map(([user, category, files, title, body, ctaLabel], i) => {
  const author = db.data.users.find((u) => u.id === 'u-' + user);
  if (!author) throw new Error('Missing demo account ' + user);
  const urls = files.split(' ').map((name) => '/media/samples/' + name);
  const video = files.endsWith('.mp4');
  const createdAt = now - (i * 12 + 3) * 60000;
  const id = 'sample-' + user;
  const existing = db.data.signals.find((s) => s.id === id);
  if (existing) return { ...existing, createdAt, expiresAt: now + 7 * 86400000 };
  return {
    id,
    authorId: author.id,
    zone: author.zone,
    category,
    title,
    body,
    ctaLabel,
    tags: ['#Hyderabad', '#' + category, '#' + author.zone.replace(/ /g, '')],
    mediaType: video ? 'video' : urls.length > 1 ? 'carousel' : 'image',
    imageUrls: video ? [] : urls,
    videoUrl: video ? urls[0] : null,
    aspectRatio: '4:3',
    lat: author.lat,
    lng: author.lng,
    createdAt,
    expiresAt: now + 7 * 86400000,
    likes: [],
    likeCount: 0,
    comments: [],
    bookmarks: [],
    confirmations: [],
    poll: null,
    moderationStatus: 'approved',
  };
});
db.data.signals = [...posts, ...db.data.signals.filter((s) => !posts.some((p) => p.id === s.id))];
db.save();
console.log('Refreshed six sample posts. Total saved posts:', db.data.signals.length);
