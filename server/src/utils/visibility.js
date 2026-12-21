const db = require('../db');

function visibleAuthor(author, viewer) {
  if (!author || author.status === 'banned' || viewer?.status === 'banned') return false;
  if (author.id === viewer?.id) return true;
  if (viewer && (author.blockedIds?.includes(viewer.id) || viewer.blockedIds?.includes(author.id)))
    return false;
  return !author.privateAccount || !!(viewer && author.followers?.includes(viewer.id));
}

function visibleSignal(signal, viewer, now = Date.now()) {
  if (signal.expiresAt <= now || signal.scheduledAt > now || signal.moderationStatus === 'rejected')
    return false;
  if (signal.moderationStatus === 'pending_review' && signal.authorId !== viewer?.id) return false;
  return visibleAuthor(
    db.data.users.find((user) => user.id === signal.authorId),
    viewer,
  );
}

function visibleStory(story, viewer, now = Date.now()) {
  if (story.expiresAt <= now || story.scheduledAt > now) return false;
  if (
    story.signalId &&
    !db.data.signals.some((s) => s.id === story.signalId && s.moderationStatus === 'approved')
  )
    return false;
  return visibleAuthor(
    db.data.users.find((user) => user.id === story.authorId),
    viewer,
  );
}
module.exports = { visibleAuthor, visibleSignal, visibleStory };
