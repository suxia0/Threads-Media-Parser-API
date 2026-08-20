export interface UrlParts {
  username?: string;
  shortcode: string;
  isShareLink: boolean;
}

export const extractUrlParts = (url: string): UrlParts | null => {
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;

    // Match post link: /@username/post/shortcode
    const postMatch = pathname.match(/^\/@([\w.]+)\/post\/([\w-]+)\/?$/);
    if (postMatch) {
      return {
        username: postMatch[1],
        shortcode: postMatch[2],
        isShareLink: false
      };
    }

    // Match share link: /share/shortcode
    const shareMatch = pathname.match(/^\/share\/([\w-]+)\/?$/);
    if (shareMatch) {
      return {
        shortcode: shareMatch[1],
        isShareLink: true
      };
    }

    // Match short link: /t/shortcode
    const shortMatch = pathname.match(/^\/t\/([\w-]+)\/?$/);
    if (shortMatch) {
      return {
        shortcode: shortMatch[1],
        isShareLink: false
      };
    }

    return null;
  } catch {
    return null;
  }
};