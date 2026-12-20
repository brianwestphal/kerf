/** Public compatibility surface for the decomposed catalog components. */
export { Catalog } from './catalog/components/catalog.js';
export {
  CatalogExample,
  type CatalogExampleAlign,
  type CatalogExampleProps,
  type CatalogExampleViewport,
} from './catalog/components/catalog-example.js';
export {
  CatalogExampleStack,
  type CatalogExampleStackProps,
  type CatalogExampleStackWidth,
} from './catalog/components/catalog-example-stack.js';
export {
  catalogEntryId,
  type CatalogPackage,
  type CatalogPackageEntry,
  type CatalogPreview,
  type CatalogReference,
  composeCatalog,
  type ComposedCatalog,
} from './catalog/packages/compose.js';
export type {
  CatalogBackgroundStyle,
  CatalogBrand,
  CatalogEntry,
  CatalogProps,
  CatalogRelated,
  CatalogResource,
  CatalogSecondaryGroup,
  CatalogSection,
  CatalogSettingsConfig,
  CatalogStageRootAttributes,
  CatalogTagFilter,
  CatalogUxReview,
  CatalogViewportPreset,
} from './catalog/types.js';
export {
  loadUxReviewProject,
  UX_REVIEW_PROJECT_PATH,
  type UxReviewCapture,
  uxReviewCaptureUrl,
} from './catalog/ux-review.js';
