"use client";

import { Button, Modal } from "@heroui/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import ArrowLeftIcon from "@/assets/icons/arrow-left.svg";
import ArrowRightIcon from "@/assets/icons/arrow-right.svg";
import CloseIcon from "@/assets/icons/close.svg";
import type { ExportPhoto } from "@/lib/export-queries";
import {
  formatExposureTime,
  formatFNumber,
  formatFocalLength,
  formatIso,
} from "@/lib/format";

export function GalleryPhotoModal({
  photos,
  selectedIndex,
  onClose,
  onSelectIndex,
}: {
  photos: ExportPhoto[];
  selectedIndex: number | null;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}) {
  const router = useRouter();
  const isOpen = selectedIndex !== null;
  const photo = selectedIndex !== null ? photos[selectedIndex] : null;
  const hasPrev = selectedIndex !== null && selectedIndex > 0;
  const hasNext = selectedIndex !== null && selectedIndex < photos.length - 1;

  useEffect(() => {
    if (selectedIndex === null) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && selectedIndex > 0) {
        e.preventDefault();
        onSelectIndex(selectedIndex - 1);
      } else if (e.key === "ArrowRight" && selectedIndex < photos.length - 1) {
        e.preventDefault();
        onSelectIndex(selectedIndex + 1);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectedIndex, photos.length, onSelectIndex]);

  const dismissOnBackdrop = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  const exifParts = photo
    ? [
        photo.exif.focalLength && formatFocalLength(photo.exif.focalLength),
        photo.exif.fNumber && formatFNumber(photo.exif.fNumber),
        photo.exif.exposureTime && formatExposureTime(photo.exif.exposureTime),
        photo.exif.iso && formatIso(photo.exif.iso),
      ].filter(Boolean)
    : [];

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      variant="blur"
    >
      <Modal.Container size="full">
        <Modal.Dialog
          aria-label="Photo viewer"
          onClick={dismissOnBackdrop}
          className="relative flex flex-col items-center justify-center gap-4 border-none bg-transparent p-0 pb-4 shadow-none md:pb-6"
        >
          {photo && (
            <>
              <Button
                isIconOnly
                variant="tertiary"
                size="lg"
                aria-label="Close"
                onPress={onClose}
                className="absolute top-4 right-4 z-10"
              >
                <CloseIcon className="size-5" />
              </Button>

              <Button
                isIconOnly
                variant="tertiary"
                size="lg"
                aria-label="Previous photo"
                isDisabled={!hasPrev}
                onPress={() => {
                  if (selectedIndex !== null) onSelectIndex(selectedIndex - 1);
                }}
                className="-translate-y-1/2 absolute top-1/2 left-4 z-10"
              >
                <ArrowLeftIcon className="size-5" />
              </Button>

              <Button
                isIconOnly
                variant="tertiary"
                size="lg"
                aria-label="Next photo"
                isDisabled={!hasNext}
                onPress={() => {
                  if (selectedIndex !== null) onSelectIndex(selectedIndex + 1);
                }}
                className="-translate-y-1/2 absolute top-1/2 right-4 z-10"
              >
                <ArrowRightIcon className="size-5" />
              </Button>

              {/* biome-ignore lint/a11y/noStaticElementInteractions: clicking beside the image dismisses the viewer */}
              {/* biome-ignore lint/a11y/useKeyWithClickEvents: ESC dismissal is handled by the focus-trapped HeroUI dialog */}
              <div
                onClick={dismissOnBackdrop}
                className="flex min-h-0 w-full flex-1 items-center justify-center"
              >
                <Link
                  href={`/assets/${photo.id}`}
                  aria-label="View photo details"
                  className="contents"
                >
                  <img
                    key={photo.id}
                    src={`/img/${photo.id}?size=preview`}
                    alt=""
                    className="max-h-full max-w-full cursor-pointer object-contain"
                  />
                </Link>
              </div>

              <div className="flex flex-col items-center gap-3">
                <div className="flex flex-col items-center gap-1 text-center">
                  {photo.exif.lensDisplayName && (
                    <p className="font-mono text-foreground text-xs">
                      {photo.exif.lensDisplayName}
                    </p>
                  )}
                  {exifParts.length > 0 && (
                    <p className="font-mono text-muted text-xs">
                      {exifParts.join(" • ")}
                    </p>
                  )}
                </div>
                <Button
                  variant="secondary"
                  onPress={() => router.push(`/assets/${photo.id}`)}
                >
                  View details
                </Button>
              </div>
            </>
          )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
