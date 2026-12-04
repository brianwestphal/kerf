import '@kerfjs/ui/foundation.css';
import '@kerfjs/ui/document.css';
import '@kerfjs/ui/layout.css';
import '@kerfjs/ui/pane.css';
import '@kerfjs/ui/toolbar.css';
import '@kerfjs/ui/toolbar-control-group.css';
import '@kerfjs/ui/toolbar-text.css';
import '@kerfjs/ui/list.css';
import '@kerfjs/ui/content-item.css';
import '@kerfjs/ui/tab-bar-item.css';
import '@kerfjs/ui/tab-bar.css';
import '@kerfjs/ui/resizable-region.css';
import '@kerfjs/ui/workbench.css';
import '@kerfjs/ui/nav-stack.css';
import '@kerfjs/ui/paged-view.css';
import '@kerfjs/ui/tab-navigator.css';

import { ContentItem } from '@kerfjs/ui/content-item';
import { List } from '@kerfjs/ui/list';
import { LucideIcon } from '@kerfjs/ui/lucide-icon';
import { NavStack, type NavStackView } from '@kerfjs/ui/nav-stack';
import { PagedView } from '@kerfjs/ui/paged-view';
import { Pane } from '@kerfjs/ui/pane';
import { TabBar, type TabBarPresentation } from '@kerfjs/ui/tab-bar';
import {
  TabBarItem,
  type TabBarItemPresentation,
} from '@kerfjs/ui/tab-bar-item';
import { TabNavigator } from '@kerfjs/ui/tab-navigator';
import { Toolbar } from '@kerfjs/ui/toolbar';
import { ToolbarControlGroup } from '@kerfjs/ui/toolbar-control-group';
import { ToolbarText } from '@kerfjs/ui/toolbar-text';
import { wireNavStack } from '@kerfjs/ui/wire-nav-stack';
import { wirePagedViews } from '@kerfjs/ui/wire-paged-views';
import { wireScrollDividers } from '@kerfjs/ui/wire-scroll-dividers';
import { wireTabNavigator } from '@kerfjs/ui/wire-tab-navigator';
import { Workbench } from '@kerfjs/ui/workbench';
import { mount, signal } from 'kerfjs';
import { PanelLeft, Plus } from 'lucide';

/**
 * Scroll dividers across every pinned-chrome arrangement: a Pane (scrolling,
 * fitting, and `always` / `none`), a Workbench work area and rail, TabBar
 * strips in each presentation (and right-to-left), a NavStack (plain views
 * that push and pop, and a view that is a Pane), a TabScaffold whose tabs
 * hold a NavStack and short content, a TabScaffold scene that is a Pane,
 * NavStacks and TabScaffolds with `always` / `none` chrome dividers, and an app-owned `targets` arrangement
 * whose chrome is a Toolbar and a List.
 */
const items = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <ContentItem>{`Item ${index + 1}`}</ContentItem>
  ));

const iconGroup = (label: string, icon: typeof Plus, name: string) => (
  <ToolbarControlGroup appearance="borderless" single>
    <button type="button" aria-label={label}>
      <LucideIcon icon={icon} name={name} />
    </button>
  </ToolbarControlGroup>
);

const pane = (
  name: string,
  count: number,
  chromeDividers?: 'scroll' | 'always' | 'none',
) => (
  <div data-case={name} style="height: 320px; display: grid">
    <Pane
      chromeDividers={chromeDividers}
      header={
        <Toolbar
          label={`${name} Header`}
          leading={<ToolbarText text="Header" size="large" />}
        />
      }
      footer={
        <Toolbar
          label={`${name} Footer`}
          leading={<ToolbarText text="Footer" size="small" />}
        />
      }
    >
      {items(count)}
    </Pane>
  </div>
);

const NAMES = [
  'Overview',
  'Backlog',
  'Activity',
  'Automations',
  'Settings',
  'Releases',
  'Milestones',
  'Reports',
];

const tabBar = (
  name: string,
  presentation: TabBarPresentation,
  dir?: 'rtl',
) => {
  const tab: TabBarItemPresentation =
    presentation === 'segmented' ? 'segmented' : 'pill';
  return (
    <div data-case={name} dir={dir} style="width: 360px">
      <TabBar
        id={name}
        label={name}
        presentation={presentation}
        leading={iconGroup('Show Sidebar', PanelLeft, 'panel-left')}
        trailing={iconGroup('Add Tab', Plus, 'plus')}
      >
        {NAMES.map((label, index) => (
          <TabBarItem
            id={`${name}-${index}`}
            name={label}
            selected={index === 0}
            closable={false}
            presentation={tab}
            size={presentation === 'segmented' ? 'compact' : 'default'}
          />
        ))}
      </TabBar>
    </div>
  );
};

const LIST_VIEW: NavStackView = {
  key: 'list',
  toolbar: { title: 'Inbox' },
  content: <>{items(24)}</>,
};
const DETAIL_VIEW: NavStackView = {
  key: 'detail',
  toolbar: { title: 'Message' },
  content: <>{items(1)}</>,
};
const stackViews = signal<NavStackView[]>([LIST_VIEW]);
const FLAT_SEPARATOR_VIEW: NavStackView = {
  key: 'flat',
  toolbar: { title: 'Flat view' },
  content: items(1),
};
const SUNKEN_SEPARATOR_VIEW: NavStackView = {
  key: 'sunken',
  toolbar: { title: 'Sunken View' },
  pane: { appearance: 'sunken' },
  content: items(1),
};
const separatorStackViews = signal<NavStackView[]>([FLAT_SEPARATOR_VIEW]);
const scaffoldTab = signal<'feed' | 'about'>('feed');
const panePage = signal<'project' | 'stats'>('project');

const root = document.querySelector<HTMLElement>('[data-fixture-root]')!;
mount(root, () => (
  <List gap>
    {pane('pane-scroll', 16)}
    {pane('pane-fits', 1)}
    {pane('pane-always', 1, 'always')}
    {pane('pane-none', 16, 'none')}
    <div
      data-case="pane-paged"
      style="width: min(100%, 420px); height: 360px; display: grid"
    >
      <Pane
        header={
          <Toolbar
            label="Project sidebar"
            leading={<ToolbarText text="Project Sidebar" />}
          />
        }
        footer={
          <Toolbar
            label="Project status"
            leading={<ToolbarText text="Project Status" />}
          />
        }
      >
        <PagedView
          id="sidebar-pages"
          label="Sidebar Pages"
          page={panePage.value}
          pages={[
            { id: 'project', label: 'Project', content: items(24) },
            { id: 'stats', label: 'Host Stats', content: items(16) },
          ]}
        />
      </Pane>
    </div>
    <div data-case="workbench" style="height: 360px; display: grid">
      <Workbench
        id="bench"
        label="Bench"
        mainToolbar={{
          label: 'Editor',
          title: <ToolbarText text="Editor" size="xlarge" />,
        }}
        mainHeader={<ContentItem>Supporting copy</ContentItem>}
        mainBottomToolbar={{
          label: 'Status',
          leading: <ToolbarText text="Ready" size="small" />,
        }}
        main={<>{items(16)}</>}
        leftRail={{
          label: 'Files',
          toolbar: { label: 'Files', title: <ToolbarText text="Files" /> },
          content: <>{items(16)}</>,
        }}
      />
    </div>
    <div data-case="nav-stack" style="height: 360px; display: grid">
      <NavStack
        id="stack"
        label="Stack"
        views={stackViews.value}
        bottomToolbar={{ label: 'Stack' }}
      />
    </div>
    <div data-case="nav-stack-pane" style="height: 360px; display: grid">
      <NavStack
        id="stack-pane"
        label="Stack with a Pane"
        views={[
          {
            key: 'pane',
            toolbar: { title: 'Pane View' },
            header: <ToolbarText text="Filters" size="small" />,
            headerList: { gap: 'xs', textInsets: 'rl' },
            footer: <ToolbarText text="24 items" size="small" />,
            footerList: { textInsets: 'rl' },
            pane: { contentElement: 'main', contentLabel: 'Pane Items' },
            content: items(24),
          },
        ]}
        bottomToolbar={{ label: 'Pane Stack' }}
      />
    </div>
    <div data-case="nav-stack-separator" style="height: 300px; display: grid">
      <NavStack
        id="stack-separator"
        label="Automatic Separator"
        views={separatorStackViews.value}
        bottomToolbar={{ label: 'Status' }}
      />
    </div>
    <div
      data-case="nav-stack-separator-hidden"
      style="height: 300px; display: grid"
    >
      <NavStack
        id="stack-separator-hidden"
        label="Hidden Separator"
        views={[SUNKEN_SEPARATOR_VIEW]}
        separator="hidden"
        chromeDividers="always"
        bottomToolbar={{ label: 'Status' }}
      />
    </div>
    <div data-case="tab-scaffold" style="height: 420px; display: grid">
      <TabNavigator
        id="scaffold"
        label="Sections"
        active={scaffoldTab.value}
        tabs={[
          {
            id: 'feed',
            label: 'Feed',
            content: (
              <NavStack
                id="feed-stack"
                label="Feed"
                views={[
                  {
                    key: 'feed',
                    toolbar: { title: 'Feed' },
                    content: <>{items(24)}</>,
                  },
                ]}
              />
            ),
          },
          { id: 'about', label: 'About', content: <>{items(2)}</> },
        ]}
      />
    </div>
    <div data-case="tab-scaffold-pane" style="height: 360px; display: grid">
      <TabNavigator
        id="scaffold-pane"
        label="Scaffold with a pane"
        active="pane"
        tabs={[
          {
            id: 'pane',
            label: 'Pane',
            content: (
              <Pane
                header={
                  <Toolbar
                    label="Pane Scene Header"
                    leading={<ToolbarText text="Filters" size="small" />}
                  />
                }
              >
                {items(24)}
              </Pane>
            ),
          },
        ]}
      />
    </div>
    {(['always', 'none'] as const).map((chromeDividers) => (
      <div
        data-case={`nav-stack-${chromeDividers}`}
        style="height: 300px; display: grid"
      >
        <NavStack
          id={`stack-${chromeDividers}`}
          label={`Stack ${chromeDividers}`}
          chromeDividers={chromeDividers}
          views={[
            {
              key: 'root',
              toolbar: { title: 'Root' },
              // `always` fits (a line with nothing scrolled), `none` overflows.
              content: <>{items(chromeDividers === 'always' ? 1 : 24)}</>,
            },
          ]}
          bottomToolbar={{ label: `Stack ${chromeDividers}` }}
        />
      </div>
    ))}
    <div data-case="tab-scaffold-hidden" style="height: 300px; display: grid">
      <TabNavigator
        id="scaffold-hidden"
        label="Hidden Separator"
        active="only"
        separator="hidden"
        chromeDividers="always"
        tabs={[
          {
            id: 'only',
            label: 'Only',
            appearance: 'sunken',
            content: <>{items(24)}</>,
          },
        ]}
      />
    </div>
    <div
      data-case="tab-scaffold-sunken-pane"
      style="height: 300px; display: grid"
    >
      <TabNavigator
        id="scaffold-sunken-pane"
        label="Sunken Pane scene"
        active="only"
        tabs={[
          {
            id: 'only',
            label: 'Only',
            content: <Pane appearance="sunken">{items(1)}</Pane>,
          },
        ]}
      />
    </div>
    {(['always', 'none'] as const).map((chromeDividers) => (
      <div
        data-case={`tab-scaffold-${chromeDividers}`}
        style="height: 300px; display: grid"
      >
        <TabNavigator
          id={`scaffold-${chromeDividers}`}
          label={`Sections ${chromeDividers}`}
          active="only"
          chromeDividers={chromeDividers}
          tabs={[
            {
              id: 'only',
              label: 'Only',
              content: <>{items(chromeDividers === 'always' ? 1 : 24)}</>,
            },
          ]}
        />
      </div>
    ))}
    {tabBar('tabs-rail', 'rail')}
    {tabBar('tabs-segmented', 'segmented')}
    {tabBar('tabs-inspector', 'inspector')}
    {tabBar('tabs-rtl', 'rail', 'rtl')}
    <div
      data-case="targets"
      style="height: 240px; display: grid; grid-template-rows: auto minmax(0, 1fr) auto"
    >
      <Toolbar
        label="Target Top"
        leading={<ToolbarText text="Top" size="small" />}
      />
      <div id="target-scroller" style="overflow: auto">
        {items(12)}
      </div>
      <List>
        <ContentItem>Bottom</ContentItem>
      </List>
    </div>
  </List>
));

const targets = root.querySelector<HTMLElement>('[data-case="targets"]')!;
targets.querySelector('[data-component="toolbar"]')!.id = 'target-top';
targets.querySelector('[data-component="list"]')!.id = 'target-bottom';

wirePagedViews(root, {
  onPageChange: (page) => {
    if (page === 'project' || page === 'stats') panePage.value = page;
  },
});
wireNavStack(root.querySelector<HTMLElement>('#stack')!, {
  duration: 0,
  onBack: () => {
    stackViews.value = stackViews.value.slice(0, -1);
  },
});
wireNavStack(root.querySelector<HTMLElement>('#stack-separator')!, {
  duration: 0,
  onBack: () => {
    separatorStackViews.value = [FLAT_SEPARATOR_VIEW];
  },
});
wireTabNavigator(root.querySelector<HTMLElement>('#scaffold')!, {
  onSelect: (id) => {
    scaffoldTab.value = id as 'feed' | 'about';
  },
});
Object.assign(window, {
  pushDetail: () => {
    stackViews.value = [LIST_VIEW, DETAIL_VIEW];
  },
  pushSunkenSeparatorView: () => {
    separatorStackViews.value = [FLAT_SEPARATOR_VIEW, SUNKEN_SEPARATOR_VIEW];
  },
});

const dispose = wireScrollDividers(root, {
  targets: [
    { scroller: 'target-scroller', top: 'target-top', bottom: 'target-bottom' },
  ],
});
(
  window as unknown as {
    disposeScrollDividers: () => void;
    installDuplicateScrollDividers: () => () => void;
  }
).disposeScrollDividers = dispose;
(
  window as unknown as { installDuplicateScrollDividers: () => () => void }
).installDuplicateScrollDividers = () => wireScrollDividers(root);
