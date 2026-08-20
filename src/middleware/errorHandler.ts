import { Context } from 'hono';

export const errorHandler = (error: Error, c: Context) => {
  console.error('Error:', error.message);
  return c.json(
    {
      success: false,
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
      message: error.message
    },
    { status: 500 }
  );
};