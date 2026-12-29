import React, { useState } from 'react';

// Keep original artwork available locally and if the image service fails.
export default function Photo({ src, className, sizes = '100vw', lazy = false, logo = false }) {
  const [fallback, setFallback] = useState(false);
  const resize = import.meta.env.PROD && !fallback;
  const widths = logo ? [200, 400] : [480, 768, 1024];
  const url = width => '/.netlify/images?url=' + encodeURIComponent(src) + '&w=' + width + '&q=' + (logo ? 94 : 84);
  return <img className={className} src={resize ? url(widths.at(-1)) : src}
    srcSet={resize ? widths.map(w => url(w) + ' ' + w + 'w').join(', ') : undefined}
    sizes={resize ? sizes : undefined} width={logo ? 814 : 1024} height={logo ? 319 : 1024}
    alt={logo ? 'EFItrix' : ''} loading={lazy ? 'lazy' : 'eager'} decoding="async"
    onError={resize ? () => setFallback(true) : undefined} />;
}
