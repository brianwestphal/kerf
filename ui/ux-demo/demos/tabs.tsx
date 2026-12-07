import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { LoadingSpinner } from '@kerfjs/ui/loading-spinner';
import { LucideIcon } from '@kerfjs/ui/lucide-icon';
import { TabBar } from '@kerfjs/ui/tab-bar';
import { TabBarItem } from '@kerfjs/ui/tab-bar-item';
import { CircleDot, PanelLeft, X } from 'lucide';

const extensionAttributes = {
  'data-demo-tab-source': 'workspace',
  'data-Action': 'unsafe-root-action',
  'data-Tab-Id': 'unsafe-tab-id',
  'data-Tab-Dragging': 'true',
  'data-Tab-Drop-Position': 'before',
  role: 'menuitem',
};

export function TabsDemo() {
  return (
    <CatalogExampleStack rootAttributes={{ 'data-demo': 'tabs' }}>
      <CatalogExample label="Selected and Closable" align="none">
        <TabBar id="tab-bar-item-selected" label="Selected TabBarItem Specimen">
          <TabBarItem
            id="guidelines"
            name="Guidelines"
            selected
            leading={<LucideIcon icon={PanelLeft} name="panel-left" />}
            closeIcon={<LucideIcon icon={X} name="custom-tab-close" />}
            rootAttributes={extensionAttributes}
          />
        </TabBar>
      </CatalogExample>
      <CatalogExample label="Close Disabled" align="none">
        <TabBar id="tab-bar-item-close-disabled" label="Read-Only Session">
          <TabBarItem
            id="shared-terminal"
            name="Shared Terminal"
            selected
            closeDisabledReason="This session is read-only."
          />
        </TabBar>
      </CatalogExample>
      <CatalogExample label="Compact and Segmented" align="none">
        <TabBar
          id="tab-bar-item-compact"
          label="Compact TabBarItem Specimen"
          presentation="segmented"
        >
          <TabBarItem
            id="activity"
            name="Activity"
            selected
            closable={false}
            presentation="segmented"
            size="compact"
          />
          <TabBarItem
            id="status"
            name="Status"
            closable={false}
            leading={<LucideIcon icon={CircleDot} name="circle-dot" />}
            presentation="icon-only"
            size="compact"
          />
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Project Tabs with Descriptions"
        note="Project names stay on top and workspace names sit below. Both lines align to the start. Tabs keep their existing heights and can share a strip with one-line tabs."
        align="none"
        rootAttributes={{ 'data-demo-tab-descriptions': '' }}
      >
        <TabBar id="project-description-tabs" label="Mixed Project Tabs">
          <TabBarItem
            id="local-project"
            name="Local Project"
            closable={false}
          />
          <TabBarItem
            id="remote-docs"
            name="Remote Docs"
            description="Build Mac Workspace"
            selected
            closable={false}
          />
          <TabBarItem
            id="atlas-project"
            name="Atlas"
            description="Remote Integration Workspace"
            size="compact"
            labelMaxWidth={86}
            closable={false}
          />
        </TabBar>
      </CatalogExample>
      <CatalogExample label="Truncated Label" align="none">
        <TabBar
          id="tab-bar-item-truncated"
          label="Truncated TabBarItem Specimen"
        >
          <TabBarItem
            id="long-label"
            name="A Deliberately Long Document Name"
            selected
            closable={false}
            labelMaxWidth={120}
          />
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Drop Target and Visible Name"
        note="The drop-target state paints a brand ring. A visible name expands instead of clipping an inline loading treatment, up to the width of its strip."
        align="none"
      >
        <TabBar
          id="tab-bar-item-drop-target"
          label="Drop-Target TabBarItem Specimen"
        >
          <TabBarItem
            id="project-grid"
            name="Project Grid"
            selected
            closable={false}
          />
          <TabBarItem
            id="accounting"
            name="Accounting Project"
            closable={false}
            dropTarget
            labelMaxWidth={80}
            nameOverflow="visible"
          />
        </TabBar>
      </CatalogExample>
      <CatalogExample label="Placeholder" align="none">
        <TabBar
          id="tab-bar-item-placeholder"
          label="Loading TabBarItem Specimen"
        >
          <TabBarItem id="loading" name="" placeholder />
        </TabBar>
      </CatalogExample>
      <CatalogExample
        label="Pending"
        note="A known tab that is still opening keeps its quiet name and a trailing spinner. It stays selectable while its panel shows placeholders and keeps the live tab’s geometry. Application Tabs opts into reordering while a tab opens."
        align="none"
      >
        <TabBar id="tab-bar-item-pending" label="Pending TabBarItem Specimen">
          <TabBarItem id="hot-sheet" name="hot-sheet" selected />
          <TabBarItem
            id="alpha"
            name="alpha"
            pending
            trailing={<LoadingSpinner />}
          />
          <TabBarItem id="beta" name="beta" />
        </TabBar>
      </CatalogExample>
    </CatalogExampleStack>
  );
}
