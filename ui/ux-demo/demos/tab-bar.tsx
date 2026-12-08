import { Button } from '@kerfjs/ui/button';
import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { uiColor } from '@kerfjs/ui/css-values';
import { LucideIcon } from '@kerfjs/ui/lucide-icon';
import { TabBar } from '@kerfjs/ui/tab-bar';
import { TabBarItem } from '@kerfjs/ui/tab-bar-item';
import { Text } from '@kerfjs/ui/text';
import {
  ToolbarButton,
  ToolbarControlGroup,
} from '@kerfjs/ui/toolbar-control-group';
import type { TabBarFit } from '@kerfjs/ui/wire-tab-bars';
import { signal } from 'kerfjs';
import {
  LayoutGrid,
  MessageSquare,
  PanelBottomClose,
  PanelLeft,
  Plus,
  Save,
  SquarePlus,
  SquareTerminal,
  TriangleAlert,
} from 'lucide';

/** The adaptive example's bar id, whose fit `adaptTabBarDemoEnd` follows. */
export const ADAPTIVE_END_TAB_BAR_ID = 'adaptive-end-tab-bar';
/** App-owned: the adaptive example shows its compact end action. */
export const adaptiveEndCompact = signal(false);
const CONTENT_WIDTH_TAB_BAR_ID = 'content-width-tab-bar';
export const contentWidthSelection = signal('content-session');
export const snapDrawerSelection = signal<string | undefined>(undefined);
const contentWidthShortfall = signal(0);
let wideEndWidth = 0;

/**
 * The `wireTabBars` `onFitChange` handler for the adaptive example. While the
 * wide end action is shown, remember its width and swap to the compact one as
 * soon as the tabs overflow; swap back only once the free room covers the
 * difference, so the bar never oscillates between the two.
 */
export function adaptTabBarDemoEnd(fit: TabBarFit): void {
  if (fit.barId === CONTENT_WIDTH_TAB_BAR_ID) {
    contentWidthShortfall.value = fit.selectedTabShortfall ?? 0;
    return;
  }
  if (fit.barId !== ADAPTIVE_END_TAB_BAR_ID) return;
  if (!adaptiveEndCompact.value) {
    wideEndWidth = fit.endWidth;
    if (fit.overflowing) adaptiveEndCompact.value = true;
  } else if (fit.free >= wideEndWidth - fit.endWidth) {
    adaptiveEndCompact.value = false;
  }
}

/** Start each visit with the wide end action. */
export function resetTabBarDemo(): void {
  adaptiveEndCompact.value = false;
  wideEndWidth = 0;
  contentWidthSelection.value = 'content-session';
  snapDrawerSelection.value = undefined;
  contentWidthShortfall.value = 0;
}

const tabs = (presentation: 'pill' | 'segmented' = 'pill') => [
  <TabBarItem
    id={`${presentation}-one`}
    name="Overview"
    selected
    closable={false}
    presentation={presentation}
    size={presentation === 'segmented' ? 'compact' : 'default'}
  />,
  <TabBarItem
    id={`${presentation}-two`}
    name="Activity"
    closable={false}
    presentation={presentation}
    size={presentation === 'segmented' ? 'compact' : 'default'}
  />,
];

const splitTabs = [
  'Overview',
  'Backlog',
  'Activity',
  'Automations',
  'Settings',
].map((name, index) => (
  <TabBarItem
    id={`split-${name.toLowerCase()}`}
    name={name}
    selected={index === 0}
    closable={false}
    presentation="segmented"
    size="compact"
  />
));

const overflowTabs = [
  'Overview',
  'Backlog',
  'Activity',
  'Automations',
  'Settings',
  'Releases',
  'Milestones',
  'Reports',
  'Integrations',
  'Members',
].map((name, index) => (
  <TabBarItem
    id={`overflow-${name.toLowerCase()}`}
    name={name}
    selected={index === 0}
    closable={false}
  />
));

export function TabBarDemo() {
  return (
    <CatalogExampleStack rootAttributes={{ 'data-demo': 'tab-bar' }}>
      <CatalogExample label="Rail · Intrinsic Allocation" align="none">
        <TabBar id="rail-tab-bar" label="Rail Tab Bar">
          {tabs()}
        </TabBar>
      </CatalogExample>
      <CatalogExample label="Segmented · Fill Allocation" align="none">
        <TabBar
          id="segmented-tab-bar"
          label="Segmented Tab Bar"
          presentation="segmented"
          allocation="fill"
        >
          {tabs('segmented')}
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Responsive Icon-Only Segmented Tabs"
        note="The tablist switches at 832px of its own width; each tab keeps its accessible name when its visible name hides."
        align="none"
      >
        <TabBar
          id="responsive-icon-tab-bar"
          label="Responsive Project Tabs"
          presentation="segmented"
          iconOnlyAt="wide"
        >
          <TabBarItem
            id="responsive-overview"
            name="Overview"
            selected
            closable={false}
            presentation="segmented"
            size="compact"
            leading={<LucideIcon icon={PanelLeft} name="panel-left" />}
          />
          <TabBarItem
            id="responsive-activity"
            name="Activity"
            closable={false}
            presentation="segmented"
            size="compact"
            leading={<LucideIcon icon={SquarePlus} name="square-plus" />}
          />
        </TabBar>
      </CatalogExample>
      <CatalogExample label="Inspector · Adjacent and End Actions" align="none">
        <TabBar
          id="inspector-tab-bar"
          label="Inspector Tab Bar"
          presentation="inspector"
          trailingPlacement="adjacent"
          trailing={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Add Inspector Section"
                icon={<LucideIcon icon={Plus} name="plus" />}
              />
            </ToolbarControlGroup>
          }
          end={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Create Workspace Item"
                icon={<LucideIcon icon={SquarePlus} name="square-plus" />}
              />
            </ToolbarControlGroup>
          }
        >
          {splitTabs}
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Project Strip · Primary Action"
        note="Standalone Kerf Buttons keep their own chrome in both action zones while tabs shrink and scroll."
        align="none"
      >
        <TabBar
          id="raw-action-tab-bar"
          label="Project Tabs with Primary Action"
          leading={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Project Grid"
                action="log-more"
                icon={<LucideIcon icon={LayoutGrid} name="layout-grid" />}
              />
            </ToolbarControlGroup>
          }
          trailingPlacement="adjacent"
          trailing={
            <Button emphasis="plain" action="log-more">
              Add Tab
            </Button>
          }
          end={
            <Button tone="brand" action="log-add">
              New Ticket…
            </Button>
          }
        >
          {overflowTabs}
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Single Project Tab · Shrinks Before Scrolling"
        note="In intrinsic allocation, tabs give up width by ellipsizing their names down to a minimum before the strip scrolls; the action zones keep their width. Narrow the viewport to watch the name ellipsize."
        align="none"
      >
        <TabBar
          id="shrinking-tab-bar"
          label="Workspace Project Tabs"
          leading={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Dashboard"
                icon={<LucideIcon icon={LayoutGrid} name="layout-grid" />}
              />
            </ToolbarControlGroup>
          }
          trailingPlacement="adjacent"
          trailing={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Add Project"
                icon={<LucideIcon icon={Plus} name="plus" />}
              />
            </ToolbarControlGroup>
          }
          end={
            <Button tone="brand" action="log-add">
              New Ticket…
            </Button>
          }
        >
          <TabBarItem
            id="shrinking-terminal-feedback"
            name="Terminal feedback"
            selected
          />
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Adaptive End Action"
        note="wireTabBars reports each bar's fit through onFitChange. While the tabs overflow, the app swaps the wide New Ticket… action for an icon button, and restores it once the free room covers the difference. Narrow the viewport to watch it swap."
        align="none"
      >
        <TabBar
          id={ADAPTIVE_END_TAB_BAR_ID}
          label="Adaptive Project Tabs"
          end={
            adaptiveEndCompact.value ? (
              <ToolbarControlGroup appearance="borderless" single>
                <ToolbarButton
                  ariaLabel="New Ticket…"
                  action="log-add"
                  icon={<LucideIcon icon={SquarePlus} name="square-plus" />}
                />
              </ToolbarControlGroup>
            ) : (
              <Button tone="brand" action="log-add">
                New Ticket…
              </Button>
            )
          }
        >
          <TabBarItem
            id="adaptive-terminal-feedback"
            name="Terminal feedback"
            selected
            attention
          />
          <TabBarItem id="adaptive-release-notes" name="Release notes" />
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Compact Project Tabs"
        align="none"
        viewport={{
          tokens: {
            '--kui-tab-bar-strip-min-height': '36px',
            '--kui-tab-bar-strip-padding': '2px',
            '--kui-tab-bar-strip-gap': '4px',
            '--kui-tab-bar-strip-radius': '10px',
            '--kui-tab-bar-strip-background':
              'var(--kui-color-neutral-fill-quiet)',
            '--kui-tab-bar-item-attention-color':
              'var(--kui-color-warning-on-quiet)',
          },
        }}
      >
        <TabBar id="compact-project-tab-bar" label="Compact Project Tabs">
          <TabBarItem
            id="compact-inspector"
            name="Inspector"
            presentation="icon-only"
            size="compact"
            closable={false}
            leading={<LucideIcon icon={PanelLeft} name="panel-left" />}
          />
          <TabBarItem
            id="compact-attention"
            name="A Project with a Longer Name"
            size="compact"
            labelMaxWidth={112}
            attention
            closable={false}
          />
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Tail-Preserving Names"
        note='nameTruncate="start" keeps the end of a name, and "middle" keeps its start and last path segment, so tabs that differ only at the end stay distinguishable at a capped width.'
        align="none"
      >
        <TabBar id="tail-name-tab-bar" label="Session Tabs">
          <TabBarItem
            id="tail-run-q69"
            name="Release train: run Q69G5FB0"
            selected
            labelMaxWidth={112}
            nameTruncate="start"
          />
          <TabBarItem
            id="tail-run-q6a"
            name="Release train: run Q6A1C2D3"
            labelMaxWidth={112}
            nameTruncate="start"
          />
          <TabBarItem
            id="tail-path"
            name="ui/src/components/navigation/tab-bar.tsx"
            labelMaxWidth={144}
            nameTruncate="middle"
          />
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Overflow · Scroll Dividers"
        note="When the tabs overflow, a divider marks each side of the strip with tabs scrolled out of view. wireScrollDividers reports the strip's scroll state; the tab bar draws the lines."
        align="none"
      >
        <TabBar
          id="overflow-tab-bar"
          label="Overflowing Tab Bar"
          leading={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Show Sidebar"
                icon={<LucideIcon icon={PanelLeft} name="panel-left" />}
              />
            </ToolbarControlGroup>
          }
          trailing={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Add Tab"
                icon={<LucideIcon icon={Plus} name="plus" />}
              />
            </ToolbarControlGroup>
          }
        >
          {overflowTabs}
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Whole-Tab Overflow"
        viewport={{ width: 'compact', surface: 'default' }}
      >
        <TabBar id="whole-tab-bar" label="Whole Tabs" snapTabs="whole">
          {[
            'Home',
            'Queue',
            'Runs',
            'Files',
            'Notes',
            'Logs',
            'Plans',
            'Tasks',
            'Links',
            'Teams',
            'News',
            'Jobs',
          ].map((name, index) => (
            <TabBarItem
              id={`whole-${index}`}
              name={name}
              selected={index === 0}
              closable={false}
            />
          ))}
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Snap Selection from Project Grid"
        note="The strip starts in Project Grid. Choose Release Runs or use the tab arrows to reveal a session at its snap position."
        align="none"
        viewport={{ width: 'medium', surface: 'default' }}
      >
        <TabBar
          id="snap-drawer-tabs"
          label="Snapping Drawer Tabs"
          snapTabs
          activation="manual"
          trailingPlacement="adjacent"
          leading={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Show Project Grid"
                action="clear-snap-drawer-tab"
                icon={<LucideIcon icon={LayoutGrid} name="layout-grid" />}
              />
            </ToolbarControlGroup>
          }
          trailing={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Add Drawer Tab"
                action="log-more"
                icon={<LucideIcon icon={Plus} name="plus" />}
              />
            </ToolbarControlGroup>
          }
          end={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton action="choose-snap-drawer-release">
                Release Runs
              </ToolbarButton>
            </ToolbarControlGroup>
          }
        >
          {(
            [
              ['build', 'Project Workspace'],
              ['log', 'Build Logs for the Current Release'],
              ['release', 'Release Runs and Deployment Watcher'],
            ] as const
          ).map(([id, name]) => (
            <TabBarItem
              id={id}
              name={name}
              size="compact"
              nameOverflow="visible"
              closable={false}
              selected={snapDrawerSelection.value === id}
              selectAction="select-snap-drawer-tab"
            />
          ))}
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Content-Width Terminal Tabs"
        note="Tabs keep their names and icons at full width. On a narrow rail, scroll within a long tab to reach its status and close button."
        align="none"
        viewport={{ width: 'medium', surface: 'default' }}
      >
        <TabBar
          id={CONTENT_WIDTH_TAB_BAR_ID}
          label="Content-Width Terminal Tabs"
          allocation="content"
          snapTabs="whole"
          trailingPlacement="adjacent"
          leading={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Project Grid"
                icon={<LucideIcon icon={LayoutGrid} name="layout-grid" />}
              />
            </ToolbarControlGroup>
          }
          trailing={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="New Terminal"
                icon={<LucideIcon icon={Plus} name="plus" />}
              />
            </ToolbarControlGroup>
          }
          end={
            <ToolbarControlGroup>
              <ToolbarButton>Model</ToolbarButton>
              <ToolbarButton
                ariaLabel="Save conversation"
                icon={<LucideIcon icon={Save} name="save" />}
              />
              <ToolbarButton
                ariaLabel="Hide drawer"
                icon={
                  <LucideIcon
                    icon={PanelBottomClose}
                    name="panel-bottom-close"
                  />
                }
              />
            </ToolbarControlGroup>
          }
        >
          <TabBarItem
            id="content-log"
            name="Log tail"
            selected={contentWidthSelection.value === 'content-log'}
            closable={false}
            size="compact"
            selectAction="select-content-width-tab"
          />
          <TabBarItem
            id="content-session"
            name="Release train: run Q69G5FB0"
            selected={contentWidthSelection.value === 'content-session'}
            size="compact"
            labelMaxWidth={112}
            nameTruncate="middle"
            nameTruncatePriority="suffix"
            selectAction="select-content-width-tab"
            leading={<LucideIcon icon={MessageSquare} name="message-square" />}
            trailing={
              <LucideIcon
                icon={TriangleAlert}
                name="triangle-alert"
                label="Halted"
                color={uiColor('danger-on-quiet')}
              />
            }
          />
          <TabBarItem
            id="content-jobs"
            name="Jobs"
            selected={contentWidthSelection.value === 'content-jobs'}
            closable={false}
            size="compact"
            selectAction="select-content-width-tab"
          />
        </TabBar>
        <Text
          variant="p"
          size="compact"
          tone="quiet"
          rootAttributes={{
            'data-content-tab-shortfall': String(contentWidthShortfall.value),
          }}
        >
          {contentWidthShortfall.value
            ? `Selected tab needs ${contentWidthShortfall.value}px more room`
            : 'Selected tab fits'}
        </Text>
      </CatalogExample>
      <CatalogExample label="Selected Tab Priority" align="none">
        <TabBar
          id="selected-priority-tab-bar"
          label="Terminal Drawer Tabs"
          snapTabs
          prioritizeSelectedTab
          trailingPlacement="adjacent"
          leading={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="Project Grid"
                icon={<LucideIcon icon={LayoutGrid} name="layout-grid" />}
              />
            </ToolbarControlGroup>
          }
          trailing={
            <ToolbarControlGroup appearance="borderless" single>
              <ToolbarButton
                ariaLabel="New Terminal"
                icon={<LucideIcon icon={Plus} name="plus" />}
              />
            </ToolbarControlGroup>
          }
          end={
            <ToolbarControlGroup>
              <ToolbarButton>Model</ToolbarButton>
              <ToolbarButton
                ariaLabel="Save conversation"
                icon={<LucideIcon icon={Save} name="save" />}
              />
              <ToolbarButton
                ariaLabel="Hide drawer"
                icon={
                  <LucideIcon
                    icon={PanelBottomClose}
                    name="panel-bottom-close"
                  />
                }
              />
            </ToolbarControlGroup>
          }
        >
          {['Build Terminal', 'Test Terminal', 'Codex Chat'].map(
            (name, index) => (
              <TabBarItem
                id={`drawer-${index}`}
                name={name}
                selected={index === 2}
                size="compact"
                labelMaxWidth={112}
                leading={
                  <LucideIcon
                    icon={index === 2 ? MessageSquare : SquareTerminal}
                    name={index === 2 ? 'message-square' : 'square-terminal'}
                  />
                }
                trailing={
                  index === 2 ? (
                    <LucideIcon
                      icon={TriangleAlert}
                      name="triangle-alert"
                      label="Halted"
                      color={uiColor('danger-on-quiet')}
                    />
                  ) : undefined
                }
              />
            ),
          )}
        </TabBar>
      </CatalogExample>
    </CatalogExampleStack>
  );
}
