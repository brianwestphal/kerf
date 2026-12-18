import { Badge } from '@kerfjs/ui/badge';
import { Button } from '@kerfjs/ui/button';
import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { ListItem } from '@kerfjs/ui/list-item';
import { LucideIcon } from '@kerfjs/ui/lucide-icon';
import { PopupMenu } from '@kerfjs/ui/popup-menu';
import { Row } from '@kerfjs/ui/row';
import { PopupSurface } from '@kerfjs/ui/surface-scaffold';
import { Text } from '@kerfjs/ui/text';
import { Toolbar } from '@kerfjs/ui/toolbar';
import {
  ToolbarButton,
  ToolbarControlGroup,
} from '@kerfjs/ui/toolbar-control-group';
import { ToolbarText } from '@kerfjs/ui/toolbar-text';
import {
  Archive,
  ArrowDownAZ,
  ArrowDownWideNarrow,
  Copy,
  Ellipsis,
  Gavel,
  MessageSquare,
  Plus,
  ThumbsDown,
  ThumbsUp,
  Trash,
} from 'lucide';

import { popupRunStatuses, popupSortChoice } from './state.js';

const draftTicketTitle =
  'Keep the active project visible when the navigation panel opens';

export function PopupMenuDemo() {
  const runs = popupRunStatuses.value;
  return (
    <CatalogExampleStack
      label="PopupMenu Demo"
      rootAttributes={{ 'data-demo': 'popup-menu' }}
    >
      <CatalogExample
        label="Icon Trigger in a Toolbar Group"
        note="A single group with nestedDropdown sizes the trigger as a toolbar button; menuInset sets the menu's inset. Hover or keyboard focus shows the label as a help tag."
        align="inline-control"
      >
        <Toolbar
          label="Icon Trigger in a Toolbar Group"
          leading={
            <ToolbarControlGroup single nestedDropdown menuInset="compact">
              <PopupMenu
                label="Sort Tickets"
                icon={<LucideIcon icon={ArrowDownAZ} name="arrow-down-a-z" />}
                items={[
                  { label: 'Recently Updated', action: 'sort-recent' },
                  { label: 'Priority', action: 'sort-priority' },
                ]}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Toolbar Focus Ring" align="inline-control">
        <Toolbar
          label="Sort Focus Ring"
          leading={(['group', 'popup-menu'] as const).map((owner) => (
            <ToolbarControlGroup
              single
              nestedDropdown
              shape="pill"
              focusRing={owner === 'group' ? 'outline' : 'control'}
            >
              <PopupMenu
                label={
                  owner === 'group'
                    ? `Group Outline Sort: ${popupSortChoice.value === 'priority' ? 'Priority' : 'Recently Updated'}`
                    : 'Trigger Outline Sort'
                }
                icon={
                  owner === 'group' && popupSortChoice.value === 'priority' ? (
                    <LucideIcon
                      icon={ArrowDownWideNarrow}
                      name="arrow-down-wide-narrow"
                    />
                  ) : (
                    <LucideIcon icon={ArrowDownAZ} name="arrow-down-a-z" />
                  )
                }
                caret={false}
                focusRingOwner={owner === 'group' ? owner : undefined}
                items={[
                  {
                    kind: 'radio',
                    label: 'Recently Updated',
                    action: 'sort-recent',
                    value: 'recent',
                    checked: popupSortChoice.value === 'recent',
                  },
                  {
                    kind: 'radio',
                    label: 'Priority',
                    action: 'sort-priority',
                    value: 'priority',
                    checked: popupSortChoice.value === 'priority',
                  },
                ]}
              />
            </ToolbarControlGroup>
          ))}
        />
      </CatalogExample>
      <CatalogExample
        label="Grouped Commands with Icons"
        align="inline-control"
      >
        <Toolbar
          label="Grouped Commands with Icons"
          leading={
            <ToolbarControlGroup
              single
              content="mixed"
              nestedDropdown
              menuInset="compact"
            >
              <PopupMenu
                text="Actions"
                icon={<LucideIcon icon={Ellipsis} name="ellipsis" />}
                items={[
                  { kind: 'heading', label: 'Ticket' },
                  {
                    label: 'Duplicate',
                    action: 'log-more',
                    icon: <LucideIcon icon={Copy} name="copy" />,
                  },
                  {
                    label: 'Archive',
                    action: 'log-more',
                    icon: <LucideIcon icon={Archive} name="archive" />,
                  },
                  { kind: 'divider' },
                  {
                    label: 'Delete',
                    action: 'log-more',
                    icon: <LucideIcon icon={Trash} name="trash" />,
                    disabled: true,
                  },
                ]}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Recent Tickets" align="text-trigger">
        <PopupMenu
          text="Recent Tickets"
          items={[
            {
              label: 'KF-104',
              description: draftTicketTitle,
              accessibleDescription: `${draftTicketTitle}. Draft`,
              value: 'KF-104',
              details: <Badge>Draft</Badge>,
            },
            {
              label: 'KF-101',
              description: 'Remember the last selected workspace',
            },
          ]}
        />
      </CatalogExample>
      <CatalogExample label="Trailing Toolbar Menu" align="none">
        <Toolbar
          label="Ticket View"
          leading={<ToolbarText text="Tickets" size="xlarge" />}
          trailing={
            <ToolbarControlGroup single nestedDropdown menuInset="compact">
              <PopupMenu
                label="More Actions"
                icon={<LucideIcon icon={Ellipsis} name="ellipsis" />}
                placement="bottom-end"
                items={[
                  { label: 'Export', action: 'log-more' },
                  { label: 'Print', action: 'log-more' },
                ]}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Outlined Trigger Beside Buttons"
        note="Outside a toolbar, the secondary emphasis outlines the trigger and the compact size gives it a compact Button's height, so an Add menu sits in a row of secondary actions."
        align="inline-control"
      >
        <Row gap="s" wrap>
          <PopupMenu
            text="Add"
            emphasis="secondary"
            size="compact"
            icon={<LucideIcon icon={Plus} name="plus" />}
            items={[
              { label: 'Item', action: 'log-more' },
              { label: 'Heading', action: 'log-more' },
              { label: 'Divider', action: 'log-more' },
            ]}
          />
          <Button emphasis="secondary" size="compact" action="log-more">
            Reset
          </Button>
        </Row>
      </CatalogExample>
      <CatalogExample
        label="Status Badge Trigger"
        note="triggerContent makes a Badge the whole trigger: Kerf owns the bare button, its pill focus ring, and aria-haspopup, and label names it. The menu keeps checked choices and a submenu."
        align="text-trigger"
      >
        <PopupMenu
          label="Status: Started"
          triggerContent={
            <Badge tone="info" appearance="solid">
              Started
            </Badge>
          }
          rootAttributes={{ 'data-popup-badge-menu': '' }}
          items={[
            { label: 'Not Started', action: 'log-more', checked: false },
            {
              label: 'Started',
              checked: true,
              submenu: [
                { label: 'Working', action: 'log-more', checked: true },
                { label: 'Testing', action: 'log-more', checked: false },
              ],
            },
            { label: 'Completed', action: 'log-more', checked: false },
          ]}
        />
      </CatalogExample>
      <CatalogExample
        label="Checked Choices"
        note="Open the menu to compare a checked choice, an unchecked choice that keeps the checkmark space, and a plain command that keeps it too because its menu holds choices. Choosing a sort option updates the checks."
        align="text-trigger"
      >
        <PopupMenu
          text="Sort Choices"
          rootAttributes={{ 'data-popup-checked-menu': '' }}
          items={[
            {
              label: 'Updated',
              action: 'sort-recent',
              checked: popupSortChoice.value === 'recent',
            },
            {
              label: 'Priority',
              action: 'sort-priority',
              checked: popupSortChoice.value === 'priority',
            },
            { kind: 'divider' },
            { label: 'More Sort Options', action: 'log-more' },
          ]}
        />
      </CatalogExample>
      <CatalogExample
        label="Single-Choice Sort"
        note="Choose one sort order. The checkmark moves to the selected option."
        align="text-trigger"
      >
        <PopupMenu
          text="Sort Order"
          items={[
            { kind: 'heading', label: 'Sort Options' },
            {
              kind: 'radio',
              label: 'Updated',
              action: 'sort-recent',
              value: 'recent',
              checked: popupSortChoice.value === 'recent',
            },
            {
              kind: 'radio',
              label: 'Priority',
              action: 'sort-priority',
              value: 'priority',
              checked: popupSortChoice.value === 'priority',
            },
            { kind: 'divider' },
            { label: 'More Sort Options', action: 'log-more' },
          ]}
        />
      </CatalogExample>
      <CatalogExample
        label="Nested Decisions"
        note="The Decide submenu mixes a checked choice with plain commands, so every row keeps the check column and icons line up; the top level holds no choice and keeps the compact start."
        align="text-trigger"
      >
        <PopupMenu
          text="Decide"
          items={[
            {
              label: 'Decide',
              icon: <LucideIcon icon={Gavel} name="decide" />,
              submenu: [
                { kind: 'heading', label: 'Review' },
                {
                  label: 'Approve',
                  action: 'log-decision',
                  icon: <LucideIcon icon={ThumbsUp} name="approve" />,
                  checked: true,
                  attributes: { 'data-decision': 'approve' },
                },
                {
                  label: 'Reject',
                  action: 'log-decision',
                  icon: <LucideIcon icon={ThumbsDown} name="reject" />,
                  tone: 'danger',
                  disabled: true,
                  disabledReason: 'A price is required',
                  attributes: { 'data-decision': 'reject' },
                },
                { kind: 'divider' },
                { kind: 'heading', label: 'More' },
                {
                  label: 'Other…',
                  action: 'log-decision',
                  icon: <LucideIcon icon={Ellipsis} name="other" />,
                  attributes: { 'data-decision': 'other' },
                },
              ],
            },
          ]}
        />
      </CatalogExample>
      <CatalogExample
        label="Context Menu"
        note="Right-click the row to open actions at the pointer, or use the adjacent action button."
        align="inline-control"
      >
        <ListItem
          label="Demand draft"
          action="log-more"
          rootAttributes={{ 'data-popup-menu-context-target': '' }}
        />
        <Toolbar
          label="Context Menu"
          leading={
            <ToolbarControlGroup single>
              <ToolbarButton
                ariaLabel="Demand Actions"
                action="open-demand-actions"
                title="Demand Actions"
                icon={<LucideIcon icon={Ellipsis} name="actions" />}
              />
            </ToolbarControlGroup>
          }
        />
        <PopupMenu
          context
          label="Demand Actions"
          rootAttributes={{ 'data-popup-context-menu': '' }}
          items={[
            { label: 'Open', action: 'log-context-open' },
            {
              label: 'More Actions',
              submenu: [{ label: 'Copy Reference', action: 'log-more' }],
            },
            { label: 'Archive', action: 'log-more', tone: 'danger' },
          ]}
        />
      </CatalogExample>
      <CatalogExample
        label="Standalone in a Popup Surface"
        align="inline-control"
      >
        <PopupSurface inset="none">
          <PopupMenu
            text="Choose View"
            items={[
              { label: 'Inbox', action: 'log-more' },
              { label: 'Archive', action: 'log-more' },
            ]}
          />
        </PopupSurface>
      </CatalogExample>
      <CatalogExample
        label="Primary Toolbar Menu"
        viewport={{ width: 'full', surface: 'default' }}
      >
        <Toolbar
          label="Feedback Actions"
          position="footer"
          responsive="wrap"
          leading={<ToolbarText text="Project Feedback" size="large" />}
          trailing={
            <ToolbarControlGroup
              appearance="borderless"
              content="mixed"
              single
              nestedDropdown
            >
              <PopupMenu
                text="Share Feedback"
                emphasis="primary"
                icon={<LucideIcon icon={MessageSquare} name="message-square" />}
                placement="top-end"
                items={[
                  { label: 'Report a Problem', action: 'log-more' },
                  { label: 'Suggest an Improvement', action: 'log-more' },
                ]}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Disabled Primary Trigger" align="text-trigger">
        <PopupMenu
          text="Feedback Unavailable"
          emphasis="primary"
          disabled
          items={[{ label: 'Report a Problem', action: 'log-more' }]}
        />
      </CatalogExample>
      <CatalogExample label="Live Run Commands" align="inline-control">
        <Row gap="s" wrap>
          <PopupMenu
            label="Clear Run Status"
            icon={<LucideIcon icon={Ellipsis} name="ellipsis" />}
            rootAttributes={{ 'data-live-run-menu': '' }}
            items={
              runs.length
                ? runs.map((name) => ({
                    label: `Clear ${name}`,
                    action: 'clear-demo-run-status',
                    value: name,
                  }))
                : [{ label: 'No recent runs', disabled: true }]
            }
          />
          <Text size="compact">Recent runs: {runs.length}</Text>
          <Button
            emphasis="secondary"
            size="compact"
            action="restore-demo-run-status"
          >
            Restore Runs
          </Button>
        </Row>
      </CatalogExample>
    </CatalogExampleStack>
  );
}
