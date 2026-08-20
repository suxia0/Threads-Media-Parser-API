export const isValidThreadsUrl = (url: string): boolean => {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;
    const pathname = urlObj.pathname;

    // Check if it's a threads domain
    if (!hostname.includes('threads.com') && !hostname.includes('threads.net')) {
      return false;
    }

    // Check if pathname matches expected patterns
    const isPostLink = /^\/@[\w.]+\/post\/[\w-]+\/?$/i.test(pathname);
    const isShareLink = /^\/share\/[\w-]+\/?$/i.test(pathname);
    const isShortLink = /^\/t\/[\w-]+\/?$/i.test(pathname);

    return isPostLink || isShareLink || isShortLink;
  } catch {
    return false;
  }
};