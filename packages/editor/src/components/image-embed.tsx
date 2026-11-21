import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@pagewrite/ui/components/ui/accordion";
import { Button } from "@pagewrite/ui/components/ui/button";
import { Input } from "@pagewrite/ui/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@pagewrite/ui/components/ui/tooltip";
import { AlertCircle } from "lucide-react";
import type React from "react";
import { memo, useCallback, useState } from "react";
import { toast } from "sonner";
import { PreviewImage } from "./image-selector";

interface UrlInputWithInsertProps {
  url: string;
  placeholder: string;
  disabled?: boolean;
  tooltipMessage?: string;
  onUrlChange: (url: string) => void;
  onInsert: () => void;
}

const UrlInputWithInsert = memo(
  ({ url, placeholder, disabled = false, tooltipMessage, onUrlChange, onInsert }: UrlInputWithInsertProps) => {
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && !disabled) {
          onInsert();
        }
      },
      [disabled, onInsert],
    );

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        onUrlChange(e.target.value);
      },
      [onUrlChange],
    );

    const insertButton = (
      <Button onClick={onInsert} disabled={disabled}>
        Insert
      </Button>
    );

    return (
      <div className="flex gap-2">
        <Input
          value={url}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1"
        />
        {tooltipMessage && disabled ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex">{insertButton}</span>
              </TooltipTrigger>
              <TooltipContent>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  <span>{tooltipMessage}</span>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          insertButton
        )}
      </div>
    );
  },
);

UrlInputWithInsert.displayName = "UrlInputWithInsert";

interface ImageEmbedComponentProps {
  embedLightImage: string | null;
  embedDarkImage: string | null;
  embedLightUrl: string;
  embedDarkUrl: string;
  onImageSelect: (lightUrl: string, darkUrl?: string) => void;
  onEmbedUrlChange: (url: string, mode: "light" | "dark") => void;
}

export const ImageEmbedComponent = memo(
  ({
    embedLightImage,
    embedDarkImage,
    embedLightUrl,
    embedDarkUrl,
    onImageSelect,
    onEmbedUrlChange,
  }: ImageEmbedComponentProps) => {
    const handleEmbedInsert = useCallback(() => {
      // Light mode URL is required
      if (!embedLightUrl.trim()) {
        toast.error("Light mode image URL is required");
        return;
      }

      // Validate light mode URL
      try {
        new URL(embedLightUrl);
      } catch {
        toast.error("Please enter a valid light mode URL");
        return;
      }

      // If dark mode URL is provided, validate it too
      if (embedDarkUrl.trim()) {
        try {
          new URL(embedDarkUrl);
        } catch {
          toast.error("Please enter a valid dark mode URL");
          return;
        }
      }

      // Both URLs are valid (or dark is empty which is fine)
      onImageSelect(embedLightUrl, embedDarkUrl.trim() || undefined);
    }, [embedLightUrl, embedDarkUrl, onImageSelect]);

    const clearLightEmbed = useCallback(() => {
      onEmbedUrlChange("", "light");
      onImageSelect("", embedDarkUrl || undefined);
    }, [embedDarkUrl, onImageSelect, onEmbedUrlChange]);

    const clearDarkEmbed = useCallback(() => {
      onEmbedUrlChange("", "dark");
      onImageSelect(embedLightUrl || "", undefined);
    }, [embedLightUrl, onImageSelect, onEmbedUrlChange]);

    const handleLightUrlChange = useCallback(
      (url: string) => {
        onEmbedUrlChange(url, "light");
      },
      [onEmbedUrlChange],
    );

    const handleDarkUrlChange = useCallback(
      (url: string) => {
        onEmbedUrlChange(url, "dark");
      },
      [onEmbedUrlChange],
    );

    const [accordionValue, setAccordionValue] = useState("light");

    return (
      <Accordion
        type="single"
        collapsible
        value={accordionValue}
        onValueChange={setAccordionValue}
        className="w-full space-y-2"
      >
        <AccordionItem value="light" className="border rounded-lg">
          <AccordionTrigger className="hover:no-underline">Light Mode Image</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <UrlInputWithInsert
              url={embedLightUrl}
              placeholder="https://example.com/image.jpg"
              disabled={!embedLightUrl.trim()}
              tooltipMessage="Light mode image URL is required"
              onUrlChange={handleLightUrlChange}
              onInsert={() => {
                handleEmbedInsert();
              }}
            />
            <div className="flex items-center justify-center p-2">
              {embedLightImage && <PreviewImage src={embedLightImage} onClear={clearLightEmbed} />}
            </div>
          </AccordionContent>
        </AccordionItem>

        {embedLightImage && (
          <AccordionItem value="dark" className="border rounded-lg">
            <AccordionTrigger className="hover:no-underline">Dark Mode Image (Optional)</AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
              <UrlInputWithInsert
                url={embedDarkUrl}
                placeholder="https://example.com/image-dark.jpg (Optional)"
                disabled={!embedDarkUrl.trim()}
                tooltipMessage="Dark mode image URL is required before inserting"
                onUrlChange={handleDarkUrlChange}
                onInsert={handleEmbedInsert}
              />
              <div className="flex items-center justify-center p-2">
                {embedDarkImage && <PreviewImage src={embedDarkImage} onClear={clearDarkEmbed} />}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>
    );
  },
);

ImageEmbedComponent.displayName = "ImageEmbedComponent";
