'use client';

type YouTubeEmbedProps = {
  id: string;
  title?: string;
};

export default function YouTubeEmbed({ id, title = 'Nyfic Intro' }: YouTubeEmbedProps) {
  return (
    <div
      className="relative w-full max-w-3xl overflow-hidden rounded-xl border border-[var(--color-border)] bg-black/30"
      style={{ aspectRatio: '16 / 9', minHeight: '200px' }}
    >
      <iframe
        className="absolute inset-0 h-full w-full"
        src={`https://www.youtube.com/embed/${id}`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        loading="lazy"
      />
    </div>
  );
}

