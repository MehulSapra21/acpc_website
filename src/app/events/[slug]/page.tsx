import fs from "fs";
import path from "path";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import EventMediaGrid, { MediaItem } from "@/components/EventMediaGrid";

export default async function EventAlbumPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // Guard against invalid folder paths
  const safeSlug = /^[a-z0-9-]+$/i.test(slug) ? slug : "";
  const mediaDir = path.join(process.cwd(), "public", "events", safeSlug);

  let media: MediaItem[] = [];

  if (safeSlug && fs.existsSync(mediaDir)) {
    const files = fs
      .readdirSync(mediaDir)
      .filter((file) => /\.(mp4|mov|webm|m4v|jpg|jpeg|png|webp)$/i.test(file))
      .sort();

    media = files.map((file) => ({
      name: file,
      url: `/events/${safeSlug}/${encodeURIComponent(file)}`,
      type: /\.(mp4|mov|webm|m4v)$/i.test(file) ? "video" : "image",
    }));
  }

  const formattedTitle = safeSlug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#ededed] font-sans selection:bg-blue-500/30 pb-20">
      <Navbar />

      <main className="max-w-6xl mx-auto px-6 mt-12">
        <Link
          href="/#timeline"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-8"
        >
          ← Back to Timeline
        </Link>

        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-3">
            {formattedTitle || "Event Album"}
          </h1>
          <p className="text-gray-400">
            Event highlights — videos play automatically on loop as you scroll. Tap the sound icon on any clip to unmute.
          </p>
        </div>

        <EventMediaGrid media={media} />
      </main>
    </div>
  );
}