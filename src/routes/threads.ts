import { Hono } from 'hono';
import { fetchThreadsPost } from '../services/threadsFetcher';
import { parseThreadsPost } from '../services/threadsParser';
import { isValidThreadsUrl } from '../utils/validation';
import { extractUrlParts } from '../utils/urlParser';

export const threadsRouter = new Hono();

// Parse Threads post from URL
threadsRouter.get('/parse', async (c) => {
  try {
    const url = c.req.query('url');
    const format = c.req.query('format') || 'json';

    if (!url) {
      return c.json(
        {
          success: false,
          error: 'Missing required parameter: url',
          code: 'MISSING_URL'
        },
        { status: 400 }
      );
    }

    if (!isValidThreadsUrl(url)) {
      return c.json(
        {
          success: false,
          error: 'Invalid Threads URL',
          code: 'INVALID_URL'
        },
        { status: 400 }
      );
    }

    const urlParts = extractUrlParts(url);
    if (!urlParts) {
      return c.json(
        {
          success: false,
          error: 'Unable to parse URL structure',
          code: 'URL_PARSE_ERROR'
        },
        { status: 400 }
      );
    }

    const html = await fetchThreadsPost(url);
    if (!html) {
      return c.json(
        {
          success: false,
          error: 'Failed to fetch Threads post',
          code: 'FETCH_ERROR'
        },
        { status: 500 }
      );
    }

    const post = parseThreadsPost(html, urlParts.shortcode);
    if (!post) {
      return c.json(
        {
          success: false,
          error: 'Unable to parse post. Post may be private, deleted, or region-restricted',
          code: 'PARSE_ERROR',
          url
        },
        { status: 404 }
      );
    }

    if (format === 'detailed') {
      return c.json(
        {
          success: true,
          data: post
        },
        { status: 200 }
      );
    }

    return c.json(
      {
        success: true,
        data: {
          id: post.id,
          shortcode: post.shortcode,
          author: {
            username: post.username,
            name: post.authorName
          },
          text: post.text,
          url: post.url,
          media: post.media.map((m) => ({
            type: m.type,
            url: m.url,
            thumbnailUrl: m.thumbnailUrl,
            width: m.width,
            height: m.height,
            format: m.format
          }))
        }
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Parse error:', error);
    return c.json(
      {
        success: false,
        error: 'Internal server error',
        code: 'SERVER_ERROR'
      },
      { status: 500 }
    );
  }
});

// Parse Threads post by shortcode
threadsRouter.get('/parse/:shortcode', async (c) => {
  try {
    const shortcode = c.req.param('shortcode');
    const username = c.req.query('username');
    const format = c.req.query('format') || 'json';

    if (!shortcode) {
      return c.json(
        {
          success: false,
          error: 'Missing required parameter: shortcode',
          code: 'MISSING_SHORTCODE'
        },
        { status: 400 }
      );
    }

    const url = username
      ? `https://www.threads.com/@${username}/post/${shortcode}`
      : `https://www.threads.com/t/${shortcode}`;

    const html = await fetchThreadsPost(url);
    if (!html) {
      return c.json(
        {
          success: false,
          error: 'Failed to fetch Threads post',
          code: 'FETCH_ERROR'
        },
        { status: 500 }
      );
    }

    const post = parseThreadsPost(html, shortcode);
    if (!post) {
      return c.json(
        {
          success: false,
          error: 'Unable to parse post. Post may be private, deleted, or region-restricted',
          code: 'PARSE_ERROR',
          shortcode
        },
        { status: 404 }
      );
    }

    if (format === 'detailed') {
      return c.json(
        {
          success: true,
          data: post
        },
        { status: 200 }
      );
    }

    return c.json(
      {
        success: true,
        data: {
          id: post.id,
          shortcode: post.shortcode,
          author: {
            username: post.username,
            name: post.authorName
          },
          text: post.text,
          url: post.url,
          media: post.media.map((m) => ({
            type: m.type,
            url: m.url,
            thumbnailUrl: m.thumbnailUrl,
            width: m.width,
            height: m.height,
            format: m.format
          }))
        }
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Parse error:', error);
    return c.json(
      {
        success: false,
        error: 'Internal server error',
        code: 'SERVER_ERROR'
      },
      { status: 500 }
    );
  }
});