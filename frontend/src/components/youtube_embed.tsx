export function YoutubeEmbed({ video_id, title }: { video_id: string; title: string }) {
  return (
    <div className="youtube_embed">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video_id)}`}
        title={`${title} on YouTube`}
        loading="lazy"
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
