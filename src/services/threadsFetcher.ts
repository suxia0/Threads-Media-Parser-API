const THREADS_CRAWLER_USER_AGENT =
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

const FETCH_TIMEOUT = 30000; // 30 seconds

const withTimeout = async <T>(
  promise: Promise<T>,
  timeoutMs: number = FETCH_TIMEOUT
): Promise<T> => {
  const timeoutPromise = new Promise<T>((_, reject) =>
    setTimeout(() => reject(new Error('Fetch timeout')), timeoutMs)
  );
  return Promise.race([promise, timeoutPromise]);
};

export const fetchThreadsPost = async (url: string): Promise<string | null> => {
  try {
    const response = await withTimeout(
      fetch(url, {
        headers: {
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'User-Agent': THREADS_CRAWLER_USER_AGENT,
          'Accept-Encoding': 'gzip, deflate'
        }
      })
    );

    if (!response.ok) {
      console.error(`Threads returned HTTP ${response.status}`);
      return null;
    }

    return await response.text();
  } catch (error) {
    console.error('Failed to fetch Threads post:', error);
    return null;
  }
};