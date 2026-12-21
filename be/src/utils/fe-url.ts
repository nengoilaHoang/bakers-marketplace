export function getFrontendUrl(): string {
  const url = process.env.FE_URL?.trim().replace(/\/+$/, '');
  if (!url) {
    throw new Error('FE_URL is not configured');
  }
  return url;
}
