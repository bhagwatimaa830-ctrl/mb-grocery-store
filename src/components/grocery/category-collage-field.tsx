import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadPhoto } from "./admin-extras";
import { StoragePreview } from "./gallery-images-field";
import { COLLAGE_SLOTS, normalizeCollage } from "./collage-photos";

type CategoryCollageFieldProps = {
  /** Always 4 entries ("" = empty slot). */
  value: string[];
  onChange: (next: string[]) => void;
};

/** Four photo slots (upload or paste URL, live preview, clear) for a category's 2x2 collage. */
export function CategoryCollageField({ value, onChange }: CategoryCollageFieldProps) {
  const [busySlot, setBusySlot] = useState<number | null>(null);
  const fileRefs = useRef<(HTMLInputElement | null)[]>([]);
  const photos = normalizeCollage(value);

  const setSlot = (index: number, src: string) =>
    onChange(photos.map((p, i) => (i === index ? src : p)));

  const upload = async (index: number, file: File | undefined) => {
    if (!file) return;
    setBusySlot(index);
    try {
      const saved = await uploadPhoto(file);
      if (saved) {
        setSlot(index, saved);
        toast.success(`Photo ${index + 1} uploaded`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Photo upload failed");
    } finally {
      setBusySlot(null);
      const input = fileRefs.current[index];
      if (input) input.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div>
        <strong className="text-sm">Bestseller 2×2 collage (up to 4 photos)</strong>
        <p className="text-xs text-muted-foreground">
          Shown on the home page Bestsellers card. Empty slots use the category’s product photos.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Array.from({ length: COLLAGE_SLOTS }, (_, i) => {
          const src = photos[i] ?? "";
          return (
            <div key={i} className="space-y-2 rounded-xl border p-2">
              <div className="flex items-center gap-2">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-white">
                  {src ? (
                    <StoragePreview
                      src={src}
                      alt={`Collage photo ${i + 1} preview`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-[10px] text-muted-foreground">Photo {i + 1}</span>
                  )}
                </div>
                <Input
                  aria-label={`Collage photo ${i + 1} URL`}
                  placeholder={`Photo ${i + 1} URL`}
                  value={src}
                  onChange={(e) => setSlot(i, e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busySlot === i}
                  onClick={() => fileRefs.current[i]?.click()}
                >
                  <ImagePlus size={14} /> {busySlot === i ? "Uploading…" : "Upload"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={!src}
                  onClick={() => setSlot(i, "")}
                >
                  <X size={14} /> Clear
                </Button>
                <input
                  ref={(el) => {
                    fileRefs.current[i] = el;
                  }}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void upload(i, e.target.files?.[0])}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}