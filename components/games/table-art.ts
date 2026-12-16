import { preload } from 'react-dom';

// Match the media queries in desk.css and the individual table styles.
// Start only the visible background, even before the game mounts.
function preloadPair(small: string, large: string, media: string) {
  const options = { as: 'image', fetchPriority: 'high' } as const;
  preload('/art/arcade/atlas/' + small + '.webp', { ...options, media });
  preload('/art/arcade/atlas/' + large + '.webp', {
    ...options,
    media: 'not all and ' + media,
  });
}

export function preloadTable(name: 'liner' | 'opera' | 'equinox') {
  preloadPair('web/' + name, name, '(max-width: 640px)');
}

export function preloadScene(name: 'hanami' | 'bazaar') {
  preloadPair(
    name + '-sm',
    name,
    '(max-resolution: 1.25dppx) and (max-width: 420px)',
  );
}
