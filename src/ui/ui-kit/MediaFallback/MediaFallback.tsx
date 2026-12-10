import React, { useLayoutEffect, useState } from 'react';
type FallbackProps = { onReady?(): void; renderError: () => React.ReactNode; renderLoading?: () => React.ReactNode };
function Media({ type, renderError, renderLoading, onReady, ...props }: FallbackProps & { type: 'img' | 'audio' | 'video'; src?: string }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  useLayoutEffect(() => setStatus('loading'), [props.src]);
  if (status === 'error') return renderError() as React.ReactElement;
  const ready = () => { setStatus('ready'); onReady?.(); };
  const error = () => { setStatus('error'); onReady?.(); };
  return <>{React.createElement(type, { ...props, onError: error, onLoad: ready, onLoadedData: ready })}{status === 'loading' && renderLoading?.()}</>;
}
export const Image = (props: FallbackProps & React.ImgHTMLAttributes<HTMLImageElement>) => <Media type="img" {...props} />;
export const Video = (props: FallbackProps & React.VideoHTMLAttributes<HTMLVideoElement>) => <Media type="video" {...props} />;
export const Audio = (props: FallbackProps & React.AudioHTMLAttributes<HTMLAudioElement>) => <Media type="audio" {...props} />;
