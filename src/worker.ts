import { Hono } from 'hono';
import { threadsRouter } from './routes/threads';
import { logger } from './middleware/logger';
import { errorHandler } from './middleware/errorHandler';

const app = new Hono();

// Middleware
app.use('*', logger);

// Routes
app.route('/api/threads', threadsRouter);

// Health check
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Root endpoint with API documentation
app.get('/', (c) => {
  return c.json({
    name: 'Threads Media Parser API',
    version: '1.0.0',
    description: 'A standalone Cloudflare Workers API for parsing Threads posts and returning media download links',
    endpoints: {
      parse: {
        method: 'GET',
        path: '/api/threads/parse',
        description: 'Parse a Threads post and extract media',
        params: {
          url: 'string (required) - The Threads post URL',
          format: 'string (optional) - Response format: json or detailed (default: json)'
        },
        example: '/api/threads/parse?url=https://www.threads.com/@user/post/ABC123'
      },
      shortcode: {
        method: 'GET',
        path: '/api/threads/parse/:shortcode',
        description: 'Parse a Threads post by shortcode',
        params: {
          shortcode: 'string (required) - The post shortcode',
          username: 'string (optional) - The username for better results'
        },
        example: '/api/threads/parse/ABC123?username=user'
      },
      health: {
        method: 'GET',
        path: '/health',
        description: 'Health check endpoint'
      }
    }
  });
});

// Error handling
app.onError(errorHandler);

export default app;