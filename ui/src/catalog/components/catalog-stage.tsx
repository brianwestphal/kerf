import type { KerfUiContent } from '../../shared/content/semantic-content.js';
import { filterDataAttributes } from '../../shared/dom/extension-attributes.js';
import type {
  CatalogBackgroundStyle,
  CatalogStageRootAttributes,
  CatalogViewportPreset,
} from '../types.js';

const protectedAttributes = new Set([
  'data-catalog-stage',
  'data-background-style',
  'data-viewport-preset',
]);

interface CatalogStageProps {
  name: string;
  content: KerfUiContent;
  backgroundStyle?: CatalogBackgroundStyle;
  /** A usable preset frames the preview at its width. */
  viewport?: CatalogViewportPreset;
  rootAttributes?: CatalogStageRootAttributes;
}

/**
 * The preview canvas for an active Catalog entry. With a viewport preset the
 * canvas holds a frame of exactly that width (KF-8J8TAK), an inline-size
 * container, so components that respond to their container reflow as they
 * would at that width.
 */
export function CatalogStage({
  name,
  content,
  backgroundStyle = 'checkerboard',
  viewport,
  rootAttributes = {},
}: CatalogStageProps) {
  const safeRootAttributes = filterDataAttributes(
    rootAttributes,
    protectedAttributes,
  );
  return (
    <section
      {...safeRootAttributes}
      class="kui-catalog__stage"
      data-catalog-stage
      data-background-style={backgroundStyle}
      data-viewport-preset={viewport?.value}
      aria-label={`${name} Preview`}
    >
      <div class="kui-catalog__canvas">
        {viewport ? (
          <div
            class="kui-catalog__viewport"
            data-catalog-viewport
            style={`--_kui-catalog-viewport-width:${viewport.width}px`}
          >
            {content}
          </div>
        ) : (
          content
        )}
      </div>
    </section>
  );
}
