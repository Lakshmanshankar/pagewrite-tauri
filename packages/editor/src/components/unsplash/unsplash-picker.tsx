import { Button } from "@pagewrite/ui/components/ui/button";
import { Input } from "@pagewrite/ui/components/ui/input";
import { Skeleton } from "@pagewrite/ui/components/ui/skeleton";
import { AlertCircle, Check, ExternalLink, Loader2, Search, X } from "lucide-react";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { UnsplashPhoto } from "./types";
import { formatUnsplashMetadata, trackUnsplashDownload } from "./unsplash-service";

export interface SelectedPhotoData {
  url: string;
  author: string;
  authorLink: string;
}

export interface ImageMetadata {
  caption?: string;
  altText?: string;
  photographerName?: string;
  photographerProfileUrl?: string;
  unsplashUrl?: string;
}

export interface UnsplashPickerProps {
  selectedImageUrl?: string | null;
  onImageSelect?: (lightUrl: string, darkUrl?: string, metadata?: ImageMetadata) => void;
  onSelect?: (photo: SelectedPhotoData) => void;
}

export const UnsplashPicker = memo(({ selectedImageUrl, onImageSelect, onSelect }: UnsplashPickerProps) => {
  const [query, setQuery] = useState("");
  const [photos, setPhotos] = useState<UnsplashPhoto[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  // In-memory cache avoids repeat calls for the same query within a session
  const cache = useRef<Map<string, UnsplashPhoto[]>>(new Map());

  useEffect(() => {
    const q = query.trim().toLowerCase();
    setPage(1);

    if (q.length < 3) {
      setPhotos([]);
      setError("");
      setLoading(false);
      return;
    }

    if (cache.current.has(q)) {
      setPhotos(cache.current.get(q) ?? []);
      setError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const controller = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/unsplash?query=${encodeURIComponent(q)}&page=1`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Search failed");
          setPhotos([]);
          return;
        }
        setError("");
        const results = data.results ?? [];
        cache.current.set(q, results);
        setPhotos(results);
        setTotalPages(Math.min(data.total_pages || 1, 5));
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setError("Search failed");
        }
      } finally {
        setLoading(false);
      }
    }, 600);

    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [query]);

  const pick = useCallback(
    (photo: UnsplashPhoto) => {
      // Download tracking (required by Unsplash when a photo is used, fire and forget)
      trackUnsplashDownload(photo.id);
      setSelectedPhotoId(photo.id);

      const metadata = formatUnsplashMetadata(photo);

      if (onSelect) {
        onSelect({
          url: photo.urls.regular,
          author: photo.user.name,
          authorLink: metadata.photographerProfileUrl,
        });
      }

      if (onImageSelect) {
        onImageSelect(photo.urls.regular, undefined, {
          caption: metadata.caption,
          altText: metadata.altText,
          photographerName: metadata.photographerName,
          photographerProfileUrl: metadata.photographerProfileUrl,
          unsplashUrl: metadata.unsplashUrl,
        });
      }
    },
    [onSelect, onImageSelect],
  );

  const handleLoadMore = async () => {
    const q = query.trim().toLowerCase();
    if (loadingMore || page >= totalPages || q.length < 3) return;
    setLoadingMore(true);
    const nextPage = page + 1;

    try {
      const res = await fetch(`/api/unsplash?query=${encodeURIComponent(q)}&page=${nextPage}`);
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to load more photos");
        return;
      }
      const newPhotos = data.results ?? [];
      setPhotos((prev) => [...prev, ...newPhotos]);
      setPage(nextPage);
    } catch (_e) {
      toast.error("Failed to load more photos");
    } finally {
      setLoadingMore(false);
    }
  };

  const handleClearQuery = () => {
    setQuery("");
    setPhotos([]);
    setError("");
  };

  const trimmedQuery = query.trim();

  return (
    <div className="flex flex-col space-y-3">
      {/* Search Input */}
      <div className="relative flex items-center">
        <Search className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Unsplash (e.g. nature, architecture)..."
          className="pl-9 pr-9"
        />
        {query && (
          <button
            type="button"
            onClick={handleClearQuery}
            className="absolute right-3 text-muted-foreground hover:text-foreground"
            aria-label="Clear search query"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Photos Grid or Loading */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[380px] overflow-hidden p-1">
          {Array.from({ length: 6 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton loading placeholders
            <Skeleton key={`skeleton-${i}`} className="h-32 w-full rounded-md" />
          ))}
        </div>
      ) : trimmedQuery.length < 3 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center text-sm text-muted-foreground">
          <Search className="h-8 w-8 mb-2 opacity-40" />
          <p className="font-medium">Search high-resolution photos</p>
          <p className="text-xs mt-1">Type at least 3 characters to search Unsplash</p>
        </div>
      ) : photos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center text-sm text-muted-foreground">
          <p className="font-medium">No photos found</p>
          <p className="text-xs mt-1">Try a different search keyword</p>
        </div>
      ) : (
        <div className="flex flex-col space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[360px] overflow-y-auto p-1">
            {photos.map((photo) => {
              const isSelected = selectedPhotoId === photo.id || selectedImageUrl === photo.urls.regular;
              return (
                <div
                  key={photo.id}
                  className={`group relative overflow-hidden rounded-md border transition-all aspect-[4/3] bg-muted ${
                    isSelected ? "ring-2 ring-primary border-primary shadow-sm" : "hover:border-primary/50"
                  }`}
                >
                  <button
                    type="button"
                    className="h-full w-full p-0 border-0 bg-transparent text-left cursor-pointer focus:outline-none"
                    onClick={() => pick(photo)}
                    aria-label={photo.alt_description || photo.description || "Select Unsplash photo"}
                  >
                    <img
                      src={photo.urls.small}
                      alt={photo.alt_description ?? ""}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      loading="lazy"
                    />
                  </button>

                  {/* Selected checkmark */}
                  {isSelected && (
                    <div className="pointer-events-none absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </div>
                  )}

                  {/* Photographer attribution footer */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 pt-4 opacity-0 transition-opacity group-hover:opacity-100 z-10">
                    <a
                      href={`${photo.user.links.html}?utm_source=inferno&utm_medium=referral`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-[11px] text-white hover:underline truncate"
                    >
                      {photo.user.profile_image?.small && (
                        <img
                          src={photo.user.profile_image.small}
                          alt={photo.user.name}
                          className="h-4 w-4 rounded-full"
                        />
                      )}
                      <span className="truncate">{photo.user.name}</span>
                      <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Load More Button */}
          {page < totalPages && page < 5 && (
            <div className="flex justify-center pt-1">
              <Button variant="outline" size="sm" onClick={handleLoadMore} disabled={loadingMore}>
                {loadingMore ? (
                  <>
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                    Loading more...
                  </>
                ) : (
                  "Load More Photos"
                )}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Unsplash Attribution footer */}
      <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
        <span>
          Photos provided by{" "}
          <a
            href="https://unsplash.com?utm_source=inferno&utm_medium=referral"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline underline-offset-2 hover:text-foreground"
          >
            Unsplash
          </a>
        </span>
        {selectedImageUrl && <span className="text-primary font-medium">Photo selected</span>}
      </div>
    </div>
  );
});

UnsplashPicker.displayName = "UnsplashPicker";

export default UnsplashPicker;
