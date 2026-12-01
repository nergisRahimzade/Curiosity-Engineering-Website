// W3D1-BE: Share the site-relative image rule between writes and public reads.
export function isSiteImagePath(value) {
  // Browsers normalize backslashes and control characters in URLs.
  return typeof value === "string" && /^\/(?!\/)/.test(value) && !/[\\\u0000-\u0020\u007f]/.test(value);
}
