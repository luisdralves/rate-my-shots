import { GalleryMasonry } from "@/components/gallery-masonry";

export default function GalleryPage() {
  return (
    <div className="flex flex-col flex-1 max-w-7xl mx-auto w-full px-4 py-8 gap-6">
      <h1 className="text-3xl font-bold">Gallery</h1>
      <GalleryMasonry />
    </div>
  );
}
