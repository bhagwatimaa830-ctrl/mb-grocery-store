import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
export function ProductGallery({
  images,
  name,
  veg,
}: {
  images: string[];
  name: string;
  veg: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const change = (delta: number) => setIndex((i) => (i + delta + images.length) % images.length);
  return (
    <div>
      <div
        className="detail-photo"
        onTouchStart={(e) => setStart(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const end = e.changedTouches[0]?.clientX;
          if (start !== null && end !== undefined && Math.abs(start - end) > 40)
            change(start > end ? 1 : -1);
          setStart(null);
        }}
      >
        <img src={images[index]} alt={name} width="384" height="384" />
        <span className="veg-indicator">{veg ? "● Vegetarian" : "● Non-vegetarian"}</span>
        {images.length > 1 && (
          <>
            <Button
              className="gallery-prev"
              variant="outline"
              size="icon"
              aria-label="Previous product image"
              onClick={() => change(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              className="gallery-next"
              variant="outline"
              size="icon"
              aria-label="Next product image"
              onClick={() => change(1)}
            >
              <ChevronRight />
            </Button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="gallery-thumbnails">
          {images.map((src, i) => (
            <Button
              key={i}
              variant="outline"
              className={index === i ? "active" : ""}
              aria-label={`Product image ${i + 1}`}
              onClick={() => setIndex(i)}
            >
              <img src={src} alt="" />
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
