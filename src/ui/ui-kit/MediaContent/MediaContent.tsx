import React from 'react';
import { Image, Audio, Video } from '../MediaFallback';
type Value = { image_preview_url?: string; image_url?: string | null; audio_url?: string | null; video_url?: string | null; type: string };
export const MediaError = ({ image = '🖼', src, style }: { image?: string; src?: string | null; style?: React.CSSProperties }) => <div title="Content failed to load" data-src={src} style={{ width: '100%', aspectRatio: '1', borderRadius: 8, background: 'linear-gradient(#faecff,#cbdaff)', display: 'grid', placeContent: 'center', fontSize: 32, ...style }}>{image}</div>;
export function convertMediaContent(content: { imagePreviewUrl?: string | null; imageUrl?: string | null; audioUrl?: string | null; videoUrl?: string | null; type: string }): Value { return { image_preview_url: content.imagePreviewUrl ?? undefined, image_url: content.imageUrl, audio_url: content.audioUrl, video_url: content.videoUrl, type: content.type }; }
export function MediaContent({ content, alt, errorStyle, forcePreview, renderUnsupportedContent, ...props }: { content?: Value; alt: string; errorStyle?: React.CSSProperties; renderLoading?(): React.ReactNode; style?: React.CSSProperties; className?: string; forcePreview?: boolean; onReady?(): void; renderUnsupportedContent?(): React.ReactNode }) {
  const fallback = () => <MediaError style={errorStyle} />;
  if (forcePreview && content?.image_preview_url) return <Image src={content.image_preview_url} alt={alt} renderError={fallback} {...props} />;
  if (content?.type === 'video' && content.video_url) return <Video src={content.video_url} muted autoPlay loop playsInline renderError={fallback} {...props} />;
  if (content?.type === 'audio' && content.audio_url) return <Audio src={content.audio_url} controls renderError={fallback} {...props} />;
  const src = content?.image_url || content?.image_preview_url;
  if (src) return <Image src={src} alt={alt} renderError={fallback} {...props} />;
  return renderUnsupportedContent ? <>{renderUnsupportedContent()}</> : fallback();
}
