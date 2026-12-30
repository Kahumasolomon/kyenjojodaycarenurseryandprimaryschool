import { prisma } from "@/lib/db";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const photos = await prisma.galleryPhoto.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <main id="main">
      <style>{`
        .gallery-photo {
          -webkit-mask-image: linear-gradient(
            to bottom,
            transparent 0%,
            rgba(0, 0, 0, 0.35) 4%,
            #000 13%,
            #000 87%,
            rgba(0, 0, 0, 0.35) 96%,
            transparent 100%
          );
          mask-image: linear-gradient(
            to bottom,
            transparent 0%,
            rgba(0, 0, 0, 0.35) 4%,
            #000 13%,
            #000 87%,
            rgba(0, 0, 0, 0.35) 96%,
            transparent 100%
          );
        }

        @keyframes galleryPhotoFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @media (max-width: 639px) {
          .gallery-photo {
            animation: galleryPhotoFade 2s ease-in-out both;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .gallery-photo {
            animation: none !important;
          }
        }
      `}</style>
      <PageHeader title="School Gallery" description="Photos of our learners, facilities, and events." />
      <div className="mx-auto w-full max-w-7xl min-w-0 px-3 py-7 sm:px-4 sm:py-10">
        {photos.length === 0 ? <p className="text-sm text-gray-600">No photos uploaded yet.</p> : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {photos.map(p => (
              <div key={p.id} className="overflow-hidden rounded-lg border border-primary/20 bg-white">
                <img src={`/api/gallery/${encodeURIComponent(p.id)}`} alt={p.caption} className="gallery-photo h-48 w-full object-cover" />
                <div className="p-3"><p className="break-words text-xs font-medium text-gray-700">{p.caption}</p></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
