import type { SelectedUnsplashMetadata, UnsplashPhoto, UnsplashSearchResult } from "./types";

const UTM_PARAMS = "utm_source=inferno&utm_medium=referral";

export async function searchUnsplashPhotos(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<UnsplashSearchResult> {
  const q = query.trim().toLowerCase();
  if (q.length < 3) {
    return {
      total: 0,
      total_pages: 0,
      results: [],
    };
  }

  const safePage = Math.min(Math.max(Number(page) || 1, 1), 5);
  const response = await fetch(`/api/unsplash?query=${encodeURIComponent(q)}&page=${safePage}`, {
    signal,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Search failed");
  }

  return data;
}

/**
 * According to Unsplash API guidelines, when an image is selected/used,
 * download tracking must be triggered via the server endpoint.
 */
export function trackUnsplashDownload(photoId: string): void {
  if (!photoId) return;
  fetch(`/api/unsplash?track=${encodeURIComponent(photoId)}`).catch(() => {});
}

const UNSPLASH_HOME = "https://unsplash.com";

export function formatUnsplashMetadata(photo: UnsplashPhoto): SelectedUnsplashMetadata {
  const photographerProfileUrl = photo.user?.links?.html
    ? `${photo.user.links.html}?${UTM_PARAMS}`
    : `${UNSPLASH_HOME}?${UTM_PARAMS}`;
  const unsplashUrl = `${UNSPLASH_HOME}?${UTM_PARAMS}`;

  return {
    caption: `Photo by [${photo.user.name}](${photographerProfileUrl}) on [Unsplash](${unsplashUrl})`,
    altText: photo.alt_description || photo.description || `Photo by ${photo.user.name}`,
    photographerName: photo.user.name,
    photographerProfileUrl,
    unsplashUrl,
    downloadLocation: photo.links?.download_location,
  };
}
