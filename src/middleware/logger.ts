import { Context, Next } from 'hono';

export const logger = async (c: Context, next: Next) => {
  const start = Date.now();
  await next();
  const duration = Date.now() - start;
  const timestamp = new Date().toISOString();
  const method = c.req.method;
  const path = c.req.path;
  const status = c.res.status;

  console.log(`[${timestamp}] ${method} ${path} - ${status} (${duration}ms)`);
};