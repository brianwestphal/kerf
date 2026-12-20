import { Contrast, Moon, Sun, X, ZapOff } from 'lucide';

import { PopupMenu } from '../../components/actions/popup-menu/popup-menu.js';
import { ToolbarControlGroup } from '../../components/actions/toolbar-control-group/toolbar-control-group.js';
import { ToolbarText } from '../../components/actions/toolbar-text/toolbar-text.js';
import { ListInsetControl } from '../../components/collections/list-inset-control/list-inset-control.js';
import { ListInsetText } from '../../components/collections/list-inset-text/list-inset-text.js';
import { SearchField } from '../../components/forms/search-field/search-field.js';
import { Workbench } from '../../components/layout/workbench/workbench.js';
import { LucideIcon } from '../../components/media/lucide-icon/lucide-icon.js';
import { Text } from '../../components/typography/text/text.js';
import type {
  CatalogEntry,
  CatalogProps,
  CatalogSection,
  CatalogViewportPreset,
} from '../types.js';
import { CatalogResourceFooter } from './catalog-resource-footer.js';
import { CatalogSidebar } from './catalog-sidebar.js';
import { CatalogStage } from './catalog-stage.js';
import { CatalogUxReviewLink } from './catalog-ux-review-link.js';

function findEntry(
  sections: readonly CatalogSection[],
  id: string,
): { entry: CatalogEntry; category: string } | undefined {
  for (const section of sections) {
    for (const entry of section.entries)
      if (entry.id === id) return { entry, category: section.category };
  }
  return undefined;
}

// A preset counts only with a positive, finite width.
function usablePresets(
  presets: readonly CatalogViewportPreset[] | undefined,
): CatalogViewportPreset[] {
  return (presets ?? []).filter(
    ({ width }) => Number.isFinite(width) && width > 0,
  );
}

/**
 * Controlled, stateless component-catalog shell: a `Workbench` whose left rail
 * is the catalog navigation and whose work area is the active entry — its
 * toolbar, description, preview stage, and resource footer. The sidebar's
 * standard toggle moves into the entry toolbar while it is collapsed, and on
 * a small screen the sidebar overlays the stage like any Workbench rail.
 * An entry's `settings` render in a right-rail settings pane beside the stage,
 * with the same toggle relocation and small-screen overlay.
 */
export function Catalog({
  id = 'kui-catalog',
  brand,
  sections,
  active,
  content,
  collapsed = false,
  theme,
  increasedContrast,
  reducedMotion,
  backgroundControl = false,
  viewportPresets,
  viewportPreset,
  headerActions,
  settings,
  settingsCollapsed = false,
  settingsPanel = {},
  uxReview,
  secondarySections,
  sidebarFooter,
  status,
  backgroundStyle,
  stageRootAttributes,
  selectAction = 'catalog-select',
  toggleSidebarAction = 'catalog-toggle-sidebar',
  toggleThemeAction = 'catalog-toggle-theme',
  toggleContrastAction = 'catalog-toggle-contrast',
  toggleMotionAction = 'catalog-toggle-motion',
  selectBackgroundAction = 'catalog-select-background',
  selectViewportAction = 'catalog-select-viewport',
  toggleSecondaryAction = 'catalog-toggle-secondary',
  toggleSecondaryFilterAction = 'catalog-toggle-secondary-filter',
  toggleSettingsAction = 'catalog-toggle-settings',
  headerPlacement = 'auto',
  footerPlacement = 'auto',
  sidebar = {},
  mainToolbar,
  footerToolbar,
  className = '',
  slot,
}: CatalogProps) {
  const groups = !secondarySections
    ? []
    : 'sections' in secondarySections
      ? [secondarySections]
      : secondarySections;
  const found =
    findEntry(sections, active) ??
    findEntry(
      groups.flatMap((group) => group.sections),
      active,
    );
  const selected = found?.entry;
  const name = selected?.name ?? '';
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  const catalogName = `${brand.title} Catalog`;
  const presets = usablePresets(viewportPresets);
  const viewport = presets.find(({ value }) => value === viewportPreset);
  const displayControls =
    presets.length > 0 ||
    increasedContrast !== undefined ||
    reducedMotion !== undefined ||
    backgroundControl ||
    theme !== undefined;
  const hasSettings =
    settings !== undefined && settings !== null && settings !== false;
  const settingsTitle = settingsPanel.title ?? 'Settings';

  return (
    <main
      class={`kui-catalog ${className}`.trim()}
      data-component="catalog"
      data-sidebar-collapsed={String(collapsed)}
      data-settings-collapsed={
        hasSettings ? String(settingsCollapsed) : undefined
      }
      slot={slot}
    >
      <Workbench
        id={id}
        label={catalogName}
        leftRail={{
          label: catalogName,
          size: sidebar.size ?? 288,
          resizable: sidebar.resizable,
          separator: sidebar.separator,
          collapseMotion: sidebar.collapseMotion,
          presentation: sidebar.presentation,
          responsiveOverlayAt: sidebar.responsiveOverlayAt,
          compactOverlay: sidebar.compactOverlay,
          collapsed,
          toolbar: {
            ...sidebar.toolbar,
            label: `${catalogName} Header`,
            title: (
              <>
                {brand.logoUrl ? (
                  <ToolbarControlGroup
                    appearance="borderless"
                    content="avatar"
                    shape="rounded"
                    single
                    avatarImage={brand.logoUrl}
                  >
                    {null}
                  </ToolbarControlGroup>
                ) : null}
                <ToolbarText text={brand.title} size="large" headingLevel={1} />
              </>
            ),
            toggle: { action: toggleSidebarAction, name: catalogName },
          },
          header: (
            <ListInsetControl sides="rbl">
              <SearchField
                id={`${id}-filter`}
                label="Filter Catalog"
                placeholder="Filter items or headings"
                editorAttributes={{ 'data-catalog-filter': '' }}
                trailingAction={{
                  icon: <LucideIcon icon={X} name="x" />,
                  label: 'Clear Filter',
                  action: 'catalog-clear-filter',
                }}
              />
            </ListInsetControl>
          ),
          content: (
            <CatalogSidebar
              brand={brand}
              sections={sections}
              active={active}
              groups={groups}
              footer={sidebarFooter}
              selectAction={selectAction}
              toggleSecondaryAction={toggleSecondaryAction}
              toggleSecondaryFilterAction={toggleSecondaryFilterAction}
            />
          ),
        }}
        rightRail={
          hasSettings
            ? {
                label: name ? `${name} ${settingsTitle}` : settingsTitle,
                size: settingsPanel.size ?? 288,
                resizable: settingsPanel.resizable,
                separator: settingsPanel.separator,
                collapseMotion: settingsPanel.collapseMotion,
                presentation: settingsPanel.presentation,
                responsiveOverlayAt: settingsPanel.responsiveOverlayAt,
                compactOverlay: settingsPanel.compactOverlay,
                collapsed: settingsCollapsed,
                toolbar: {
                  ...settingsPanel.toolbar,
                  label: `${settingsTitle} Header`,
                  // A peripheral rail beside the xl entry title takes the
                  // default title size, so it never truncates at 288px.
                  title: <ToolbarText text={settingsTitle} headingLevel={2} />,
                  toggle: {
                    action: toggleSettingsAction,
                    name: settingsTitle,
                  },
                },
                content: settings,
              }
            : undefined
        }
        mainToolbar={{
          ...mainToolbar,
          label: `${name} Header`,
          // The entry title stays whole; actions wrap below it when narrow.
          responsive: mainToolbar?.responsive ?? 'wrap',
          title: <ToolbarText text={name} size="xlarge" headingLevel={2} />,
          trailing: (
            <>
              {headerActions}
              {uxReview && found ? (
                <CatalogUxReviewLink
                  uxReview={{ ...uxReview, name: uxReview.name ?? brand.title }}
                  entry={found.entry}
                  category={found.category}
                />
              ) : null}
              {displayControls ? (
                <ToolbarControlGroup
                  appearance="borderless"
                  content="mixed"
                  size="compact"
                  overflow="wrap"
                  buttonAppearance="push"
                  label="Catalog Display Settings"
                >
                  {increasedContrast !== undefined ? (
                    <button
                      type="button"
                      data-action={toggleContrastAction}
                      aria-pressed={String(increasedContrast)}
                    >
                      <LucideIcon icon={Contrast} name="contrast" />
                      <span>Contrast</span>
                    </button>
                  ) : null}
                  {reducedMotion !== undefined ? (
                    <button
                      type="button"
                      data-action={toggleMotionAction}
                      aria-pressed={String(reducedMotion)}
                    >
                      <LucideIcon icon={ZapOff} name="zap-off" />
                      <span>Reduce Motion</span>
                    </button>
                  ) : null}
                  {backgroundControl ? (
                    <PopupMenu
                      text="Background"
                      rootAttributes={{ 'data-catalog-background-menu': '' }}
                      items={[
                        { value: 'checkerboard', label: 'Checkerboard' },
                        {
                          value: 'vertical-stripes',
                          label: 'Vertical Stripes',
                        },
                        { value: 'layout-guide', label: 'Layout Guide' },
                        { value: 'surface', label: 'Surface' },
                        { value: 'sunken', label: 'Sunken' },
                      ].map(({ value, label }) => ({
                        label,
                        action: selectBackgroundAction,
                        checked: (backgroundStyle ?? 'checkerboard') === value,
                        attributes: { 'data-background-choice': value },
                      }))}
                    />
                  ) : null}
                  {presets.length > 0 ? (
                    <PopupMenu
                      text="Viewport"
                      rootAttributes={{ 'data-catalog-viewport-menu': '' }}
                      items={[
                        { value: '', label: 'Fill Stage', width: undefined },
                        ...presets,
                      ].map(({ value, label, width }) => ({
                        label,
                        description:
                          width === undefined ? undefined : `${width} px`,
                        action: selectViewportAction,
                        checked: (viewport?.value ?? '') === value,
                        attributes: { 'data-viewport-choice': value },
                      }))}
                    />
                  ) : null}
                  {theme ? (
                    <button
                      type="button"
                      data-action={toggleThemeAction}
                      aria-label={`Use ${nextTheme === 'dark' ? 'Dark' : 'Light'} Theme`}
                      data-theme-preview={theme}
                    >
                      {nextTheme === 'dark' ? (
                        <LucideIcon icon={Moon} name="moon" />
                      ) : (
                        <LucideIcon icon={Sun} name="sun" />
                      )}
                      <span>{nextTheme === 'dark' ? 'Dark' : 'Light'}</span>
                    </button>
                  ) : null}
                </ToolbarControlGroup>
              ) : null}
            </>
          ),
        }}
        mainPane={{ appearance: 'sunken' }}
        mainFooter={
          <CatalogResourceFooter
            name={name}
            resources={selected?.resources ?? []}
            related={selected?.related ?? []}
            status={status}
            selectAction={selectAction}
            toolbar={footerToolbar}
          />
        }
        mainHeader={
          selected?.description ? (
            <ListInsetText
              sides="trbl"
              rootAttributes={{ 'data-catalog-description': '' }}
            >
              <Text variant="span">{selected.description}</Text>
            </ListInsetText>
          ) : null
        }
        mainHeaderPlacement={headerPlacement}
        mainFooterPlacement={footerPlacement}
        main={
          <CatalogStage
            name={name}
            content={content}
            backgroundStyle={backgroundStyle}
            viewport={viewport}
            rootAttributes={stageRootAttributes}
          />
        }
      />
    </main>
  );
}
