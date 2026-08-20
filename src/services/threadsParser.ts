import { sanitizeText } from '../utils/sanitize';

export interface ThreadsMedia {
  type: 'photo' | 'video';
  url: string;
  thumbnailUrl?: string;
  width: number;
  height: number;
  format: string;
}

export interface ThreadsPost {
  id: string;
  shortcode: string;
  username: string;
  authorName: string;
  text: string;
  url: string;
  imageUrl?: string;
  media: ThreadsMedia[];
}

interface ThreadsVideoVersion {
  url?: string;
  width?: number;
  height?: number;
}

interface ThreadsImageCandidate {
  url?: string;
  width?: number;
  height?: number;
}

interface ThreadsRawPost {
  pk?: string;
  id?: string;
  code?: string;
  media_type?: number;
  original_width?: number;
  original_height?: number;
  video_versions?: ThreadsVideoVersion[];
  image_versions2?: { candidates?: ThreadsImageCandidate[] };
  carousel_media?: ThreadsRawPost[];
  text_post_app_info?: {
    linked_inline_media?: ThreadsRawPost;
  };
  caption?: { text?: string };
  user?: { username?: string; full_name?: string };
}

const unescapeHtml = (value: string): string =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const getMeta = (html: string, property: string): string | undefined => {
  const escapedProperty = property.replace(':', '\\:');
  const patterns = [
    new RegExp(
      `<meta[^>]+property=["']${escapedProperty}["'][^>]+content=["']([^"']*)["']`,
      'i'
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${escapedProperty}["']`,
      'i'
    )
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) {
      return unescapeHtml(match[1]);
    }
  }

  return undefined;
};

const walk = (value: unknown, visit: (value: Record<string, unknown>) => void): void => {
  if (Array.isArray(value)) {
    value.forEach((item) => walk(item, visit));
    return;
  }

  if (!value || typeof value !== 'object') {
    return;
  }

  const object = value as Record<string, unknown>;
  visit(object);
  Object.values(object).forEach((item) => walk(item, visit));
};

const findPost = (html: string, shortcode: string): ThreadsRawPost | undefined => {
  const candidates: ThreadsRawPost[] = [];
  const scriptPattern = /<script\b[^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let scriptMatch: RegExpExecArray | null;

  while ((scriptMatch = scriptPattern.exec(html)) !== null) {
    try {
      const json = JSON.parse(unescapeHtml(scriptMatch[1])) as unknown;
      walk(json, (value) => {
        if (typeof value.code === 'string') {
          candidates.push(value as ThreadsRawPost);
        }
      });
    } catch {
      // Continue to next script block
    }
  }

  return candidates.find((post) => post.code === shortcode);
};

const bestImage = (post: ThreadsRawPost, fallback?: string): ThreadsImageCandidate | undefined => {
  const mediaPosts = [post, post.text_post_app_info?.linked_inline_media].filter(
    (media): media is ThreadsRawPost => Boolean(media)
  );
  const candidates = mediaPosts.flatMap((media) => media.image_versions2?.candidates ?? []);
  return (
    [...candidates].sort(
      (a, b) => (b.width ?? 0) * (b.height ?? 0) - (a.width ?? 0) * (a.height ?? 0)
    )[0] ?? (fallback ? { url: fallback } : undefined)
  );
};

const bestVideo = (post: ThreadsRawPost): ThreadsVideoVersion | undefined => {
  const mediaPosts = [post, post.text_post_app_info?.linked_inline_media].filter(
    (media): media is ThreadsRawPost => Boolean(media)
  );
  const candidates = mediaPosts
    .flatMap((media) => media.video_versions ?? [])
    .filter((video) => Boolean(video.url));
  return [...candidates].sort(
    (a, b) => (b.width ?? 0) * (b.height ?? 0) - (a.width ?? 0) * (a.height ?? 0)
  )[0];
};

const getMediaSources = (post: ThreadsRawPost): ThreadsRawPost[] => {
  if (post.carousel_media?.length) {
    return post.carousel_media;
  }

  if (post.text_post_app_info?.linked_inline_media) {
    return [post.text_post_app_info.linked_inline_media];
  }

  return [post];
};

const parseMedia = (post: ThreadsRawPost, fallbackImage?: string): ThreadsMedia[] => {
  return getMediaSources(post).flatMap<ThreadsMedia>((mediaPost, index): ThreadsMedia[] => {
    const image = bestImage(mediaPost, index === 0 ? fallbackImage : undefined);
    const video = bestVideo(mediaPost);

    if (video?.url) {
      return [
        {
          type: 'video' as const,
          url: video.url,
          thumbnailUrl: image?.url,
          width: video.width ?? mediaPost.original_width ?? 0,
          height: video.height ?? mediaPost.original_height ?? 0,
          format: 'video/mp4'
        }
      ];
    }

    if (image?.url) {
      return [
        {
          type: 'photo' as const,
          url: image.url,
          width: image.width ?? mediaPost.original_width ?? 0,
          height: image.height ?? mediaPost.original_height ?? 0,
          format: 'image/jpeg'
        }
      ];
    }

    return [];
  });
};

export const parseThreadsPost = (html: string, shortcode: string): ThreadsPost | null => {
  const post = findPost(html, shortcode);
  if (!post) {
    return null;
  }

  const title = getMeta(html, 'og:title') ?? 'Threads post';
  const description = getMeta(html, 'og:description') ?? post.caption?.text ?? '';
  const media = parseMedia(post, getMeta(html, 'og:image'));
  const username = post.user?.username ?? title.match(/@([\w.]+)/)?.[1] ?? '';
  const authorName = post.user?.full_name ?? title.replace(/\s*\(@[^)]+\).*$/, '').trim();

  if (!post.code || !username || media.length === 0) {
    return null;
  }

  const firstMedia = media[0];

  return {
    id: post.pk ?? post.id ?? post.code,
    shortcode: post.code,
    username,
    authorName: authorName || username,
    text: sanitizeText(description),
    url: `https://www.threads.com/@${username}/post/${post.code}`,
    imageUrl: firstMedia.type === 'video' ? firstMedia.thumbnailUrl : firstMedia.url,
    media
  };
};