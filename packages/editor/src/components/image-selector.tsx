import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@pagewrite/ui/components/ui/accordion";
import { Button } from "@pagewrite/ui/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@pagewrite/ui/components/ui/tabs";
import { Camera, Link, Loader2, Upload, X } from "lucide-react";
import type React from "react";
import { memo, useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { ImageEmbedComponent } from "./image-embed";
import { type ImageMetadata, UnsplashPicker } from "./unsplash/unsplash-picker";

export type { ImageMetadata };

interface ImageSourceSelectorProps {
  onImageSelect: (lightUrl: string, darkUrl?: string, metadata?: ImageMetadata) => void;
  defaultTab?: "upload" | "embed" | "unsplash";
}

interface PreviewImageProps {
  src: string;
  onClear: () => void;
}

export const PreviewImage = memo(({ src, onClear }: PreviewImageProps) => (
  <div className="relative">
    <img src={src || "/placeholder.svg"} alt="Preview" className="max-h-48 mx-auto rounded-lg" />
    <Button
      variant="outline"
      size="sm"
      className="absolute border-none top-0 right-0 h-8 w-8 p-0 bg-transparent"
      onClick={onClear}
    >
      <X className="w-3 h-3" />
    </Button>
  </div>
));

PreviewImage.displayName = "PreviewImage";

interface DropZoneProps {
  mode: "light" | "dark";
  previewUrl: string | null;
  isUploading: boolean;
  isDragOver: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onFileSelect: (file: File) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onClear: () => void;
}

const DropZone = memo(
  ({
    mode,
    previewUrl,
    isUploading,
    isDragOver,
    fileInputRef,
    onFileSelect,
    onDragOver,
    onDragLeave,
    onDrop,
    onClear,
  }: DropZoneProps) => {
    const handleFileChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
          onFileSelect(file);
        }
      },
      [onFileSelect],
    );

    const handleClick = useCallback(() => {
      fileInputRef.current?.click();
    }, [fileInputRef]);

    const modeLabel = mode === "light" ? "Light Mode" : "Dark Mode";
    const isOptional = mode === "dark";

    return (
      <div className="space-y-2">
        <p className="text-sm font-medium">
          {modeLabel} Image{isOptional ? " (Optional)" : ""}
        </p>
        {/** biome-ignore lint/a11y/noStaticElementInteractions: image drag and drop upload */}
        <div
          className={`relative border-2 border-dashed rounded-lg flex py-4 justify-center items-center text-center transition-colors ${
            isDragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
          } ${isUploading ? "opacity-50 pointer-events-none" : ""}`}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          {isUploading ? (
            <div className="space-y-4">
              <Loader2 className="w-8 h-8 mx-auto text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Uploading image...</p>
            </div>
          ) : previewUrl ? (
            <PreviewImage src={previewUrl} onClear={onClear} />
          ) : (
            <div className="space-y-4">
              <Upload className="w-8 h-8 mx-auto text-muted-foreground" />
              <div>
                <p className="font-medium">Drop your {modeLabel.toLowerCase()} image here</p>
                <p className="text-sm text-muted-foreground">or click to browse</p>
              </div>
              <Button variant="outline" onClick={handleClick}>
                Choose File
              </Button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            disabled={isUploading}
          />
        </div>
      </div>
    );
  },
);

DropZone.displayName = "DropZone";

interface ImageUploadComponentProps {
  uploadedLightImage: string | null;
  uploadedDarkImage: string | null;
  onImageSelect: (lightUrl: string, darkUrl?: string) => void;
}

const ImageUploadComponent = memo(
  ({ uploadedLightImage, uploadedDarkImage, onImageSelect }: ImageUploadComponentProps) => {
    const [isDragOver, setIsDragOver] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const lightFileInputRef = useRef<HTMLInputElement>(null);
    const darkFileInputRef = useRef<HTMLInputElement>(null);
    const [accordionValue, setAccordionValue] = useState("light");

    const handleFileChange = useCallback(
      async (file: File, mode: "light" | "dark") => {
        if (!file.type.startsWith("image/")) {
          toast.error("Please select a valid image file");
          return;
        }

        if (file.size > 10 * 1024 * 1024) {
          toast.error("File size must be less than 10MB");
          return;
        }

        setIsUploading(true);
        try {
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = reader.result as string;
            const newLightUrl = mode === "light" ? dataUrl : uploadedLightImage;
            const newDarkUrl = mode === "dark" ? dataUrl : uploadedDarkImage;
            onImageSelect(newLightUrl || "", newDarkUrl || undefined);
            toast.success(`${mode === "light" ? "Light" : "Dark"} mode image selected`);
            setIsUploading(false);
          };
          reader.onerror = () => {
            toast.error("Failed to read image file.");
            setIsUploading(false);
          };
          reader.readAsDataURL(file);
        } catch (error) {
          console.error("Error reading image:", error);
          toast.error("Failed to read image. Please try again.");
          setIsUploading(false);
        }
      },
      [uploadedLightImage, uploadedDarkImage, onImageSelect],
    );

    const handleDragOver = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
    }, []);

    const handleDrop = useCallback(
      (e: React.DragEvent, mode: "light" | "dark") => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file) {
          handleFileChange(file, mode);
        }
      },
      [handleFileChange],
    );

    const clearLightUpload = useCallback(() => {
      onImageSelect("", uploadedDarkImage || undefined);
    }, [uploadedDarkImage, onImageSelect]);

    const clearDarkUpload = useCallback(() => {
      onImageSelect(uploadedLightImage || "", undefined);
    }, [uploadedLightImage, onImageSelect]);

    const handleLightFileSelect = useCallback(
      (file: File) => {
        handleFileChange(file, "light");
      },
      [handleFileChange],
    );

    const handleDarkFileSelect = useCallback(
      (file: File) => {
        handleFileChange(file, "dark");
      },
      [handleFileChange],
    );

    const handleLightDrop = useCallback(
      (e: React.DragEvent) => {
        handleDrop(e, "light");
      },
      [handleDrop],
    );

    const handleDarkDrop = useCallback(
      (e: React.DragEvent) => {
        handleDrop(e, "dark");
      },
      [handleDrop],
    );

    return (
      <div className="space-y-4">
        <Accordion
          type="single"
          collapsible
          value={accordionValue}
          onValueChange={setAccordionValue}
          className="w-full space-y-2"
        >
          <AccordionItem value="light" className="border rounded-lg">
            <AccordionTrigger className="hover:no-underline">Light Mode Image</AccordionTrigger>
            <AccordionContent className="pt-2">
              <DropZone
                mode="light"
                previewUrl={uploadedLightImage}
                isUploading={isUploading}
                isDragOver={isDragOver}
                fileInputRef={lightFileInputRef}
                onFileSelect={handleLightFileSelect}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleLightDrop}
                onClear={clearLightUpload}
              />
            </AccordionContent>
          </AccordionItem>

          {uploadedLightImage && (
            <AccordionItem value="dark" className="border rounded-lg">
              <AccordionTrigger className="hover:no-underline">Dark Mode Image (Optional)</AccordionTrigger>
              <AccordionContent className="pt-2">
                <DropZone
                  mode="dark"
                  previewUrl={uploadedDarkImage}
                  isUploading={isUploading}
                  isDragOver={isDragOver}
                  fileInputRef={darkFileInputRef}
                  onFileSelect={handleDarkFileSelect}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDarkDrop}
                  onClear={clearDarkUpload}
                />
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>

        <p className="text-muted-foreground mt-4 text-xs">Note: Image size must be less than 5MB</p>
      </div>
    );
  },
);

ImageUploadComponent.displayName = "ImageUploadComponent";

export function ImageSourceSelector({ onImageSelect, defaultTab = "upload" }: ImageSourceSelectorProps) {
  const [activeTab, setActiveTab] = useState<"upload" | "embed" | "unsplash">(defaultTab);
  const [uploadedLightImage, setUploadedLightImage] = useState<string | null>(null);
  const [uploadedDarkImage, setUploadedDarkImage] = useState<string | null>(null);
  const [embedLightImage, setEmbedLightImage] = useState<string | null>(null);
  const [embedDarkImage, setEmbedDarkImage] = useState<string | null>(null);
  const [embedLightUrl, setEmbedLightUrl] = useState("");
  const [embedDarkUrl, setEmbedDarkUrl] = useState("");
  const [unsplashImage, setUnsplashImage] = useState<string | null>(null);
  const [unsplashMetadata, setUnsplashMetadata] = useState<ImageMetadata | undefined>(undefined);

  const handleUploadSelect = useCallback(
    (lightUrl: string, darkUrl?: string) => {
      setUploadedLightImage(lightUrl || null);
      setUploadedDarkImage(darkUrl || null);
      onImageSelect(lightUrl, darkUrl);
    },
    [onImageSelect],
  );

  const handleEmbedSelect = useCallback(
    (lightUrl: string, darkUrl?: string) => {
      setEmbedLightImage(lightUrl || null);
      setEmbedDarkImage(darkUrl || null);
      if (lightUrl) {
        setEmbedLightUrl(lightUrl);
      }
      if (darkUrl) {
        setEmbedDarkUrl(darkUrl);
      }
      onImageSelect(lightUrl, darkUrl);
    },
    [onImageSelect],
  );

  const handleUnsplashSelect = useCallback(
    (url: string, _darkUrl?: string, metadata?: ImageMetadata) => {
      setUnsplashImage(url || null);
      setUnsplashMetadata(metadata);
      onImageSelect(url, undefined, metadata);
    },
    [onImageSelect],
  );

  const handleEmbedUrlChange = useCallback((url: string, mode: "light" | "dark") => {
    if (mode === "light") {
      setEmbedLightUrl(url);
      setEmbedLightImage(url || null);
    } else {
      setEmbedDarkUrl(url);
      setEmbedDarkImage(url || null);
    }
  }, []);

  const handleTabChange = useCallback(
    (value: string) => {
      const newTab = value as "upload" | "embed" | "unsplash";
      setActiveTab(newTab);

      if (newTab === "upload" && (uploadedLightImage || uploadedDarkImage)) {
        onImageSelect(uploadedLightImage || "", uploadedDarkImage || undefined);
      } else if (newTab === "embed" && (embedLightImage || embedDarkImage)) {
        onImageSelect(embedLightImage || "", embedDarkImage || undefined);
      } else if (newTab === "unsplash" && unsplashImage) {
        onImageSelect(unsplashImage, undefined, unsplashMetadata);
      }
    },
    [
      uploadedLightImage,
      uploadedDarkImage,
      embedLightImage,
      embedDarkImage,
      unsplashImage,
      unsplashMetadata,
      onImageSelect,
    ],
  );

  return (
    <div className="w-full mx-auto px-4">
      <Tabs value={activeTab} className="w-full" onValueChange={handleTabChange}>
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="upload" className="flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Upload
          </TabsTrigger>
          <TabsTrigger value="embed" className="flex items-center gap-2">
            <Link className="w-4 h-4" />
            URL
          </TabsTrigger>
          <TabsTrigger value="unsplash" className="flex items-center gap-2">
            <Camera className="w-4 h-4" />
            Unsplash
          </TabsTrigger>
        </TabsList>

        <div className="min-h-[420px]">
          <TabsContent value="upload" className="m-0 h-full">
            <ImageUploadComponent
              uploadedLightImage={uploadedLightImage}
              uploadedDarkImage={uploadedDarkImage}
              onImageSelect={handleUploadSelect}
            />
          </TabsContent>

          <TabsContent value="embed" className="m-0 h-full">
            <ImageEmbedComponent
              embedLightImage={embedLightImage}
              embedDarkImage={embedDarkImage}
              embedLightUrl={embedLightUrl}
              embedDarkUrl={embedDarkUrl}
              onImageSelect={handleEmbedSelect}
              onEmbedUrlChange={handleEmbedUrlChange}
            />
          </TabsContent>

          <TabsContent value="unsplash" className="m-0 h-full">
            <UnsplashPicker selectedImageUrl={unsplashImage} onImageSelect={handleUnsplashSelect} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
