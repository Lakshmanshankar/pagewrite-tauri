export interface UnsplashUrls {
  raw: string;
  full: string;
  regular: string;
  small: string;
  thumb: string;
}

export interface UnsplashUser {
  id: string;
  username: string;
  name: string;
  portfolio_url?: string | null;
  profile_image?: {
    small?: string;
    medium?: string;
    large?: string;
  };
  links: {
    html: string;
  };
}

export interface UnsplashLinks {
  self: string;
  html: string;
  download: string;
  download_location: string;
}

export interface UnsplashPhoto {
  id: string;
  slug?: string;
  created_at?: string;
  width: number;
  height: number;
  color?: string | null;
  blur_hash?: string | null;
  description?: string | null;
  alt_description?: string | null;
  urls: UnsplashUrls;
  links: UnsplashLinks;
  user: UnsplashUser;
}

export interface UnsplashSearchResult {
  total: number;
  total_pages: number;
  results: UnsplashPhoto[];
}

export interface SelectedUnsplashMetadata {
  caption: string;
  altText: string;
  photographerName: string;
  photographerProfileUrl: string;
  unsplashUrl: string;
  downloadLocation?: string;
}
