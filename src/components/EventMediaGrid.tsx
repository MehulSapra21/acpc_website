"use client";

import { useEffect, useRef, useState } from "react";

export type MediaItem = {
  name: string;
  url: string;
  type: "video" | "image";
};

function AutoPlayVideo({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { rootMargin: "150px 0px", threshold: 0.2 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    videoRef.current.muted = !muted;
    setMuted(!muted);
  };

  return (
    <div className="relative w-full h-full bg-gray-950">
      <video
        ref={videoRef}
        src={src}
        loop
        muted={muted}
        playsInline
        preload="none"
        className="w-full h-full object-cover"
      />
      <button
        type="button"
        onClick={toggleMute}
        title={muted ? "Unmute video" : "Mute video"}
        className="absolute bottom-3 right-3 bg-black/70 hover:bg-black text-white p-2 rounded-full border border-gray-700 backdrop-blur-sm transition-opacity"
      >
        {muted ? (
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default function EventMediaGrid({ media }: { media: MediaItem[] }) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (media.length === 0) {
    return (
      <div className="text-center bg-gray-900/30 border border-gray-800 rounded-xl p-12 text-gray-500">
        No photos or videos found for this event yet.
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {media.map((item) => (
          <div
            key={item.name}
            className="aspect-[4/5] bg-black border border-gray-800 rounded-xl overflow-hidden hover:border-blue-500/50 transition-colors"
          >
            {item.type === "video" ? (
              <AutoPlayVideo src={item.url} />
            ) : (
              <img
                src={item.url}
                alt={item.name}
                loading="lazy"
                decoding="async"
                onClick={() => setSelectedImage(item.url)}
                className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-300"
              />
            )}
          </div>
        ))}
      </div>

      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
        >
          <img
            src={selectedImage}
            alt="Full view"
            className="max-w-full max-h-[90vh] rounded-lg border border-gray-800"
          />
        </div>
      )}
    </>
  );
}