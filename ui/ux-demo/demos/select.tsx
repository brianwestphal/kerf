import { Badge } from '@kerfjs/ui/badge';
import { Button } from '@kerfjs/ui/button';
import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { remify, uiColor } from '@kerfjs/ui/css-values';
import { List } from '@kerfjs/ui/list';
import { ListInsetControl } from '@kerfjs/ui/list-inset-control';
import { ListItem } from '@kerfjs/ui/list-item';
import { LucideIcon } from '@kerfjs/ui/lucide-icon';
import { PopupMenu } from '@kerfjs/ui/popup-menu';
import { Row } from '@kerfjs/ui/row';
import { Select, type SelectChoice } from '@kerfjs/ui/select';
import { DialogSurface } from '@kerfjs/ui/surface-scaffold';
import { Text } from '@kerfjs/ui/text';
import { TextField } from '@kerfjs/ui/text-field';
import { Toolbar } from '@kerfjs/ui/toolbar';
import {
  ToolbarButton,
  ToolbarControlGroup,
} from '@kerfjs/ui/toolbar-control-group';
import { signal } from 'kerfjs';
import {
  Bell,
  CircleAlert,
  Ellipsis,
  Folder,
  Funnel,
  Pin,
  Plus,
  SlidersHorizontal,
  Wrench,
} from 'lucide';

import {
  itemTypes,
  selectedChoice,
  selectViewTitle,
  ticketLabelFilter,
  ticketLabels,
} from './state.js';

const toolbarChoices = [
  { value: 'quiet', label: 'Quiet', icon: Bell },
  { value: 'balanced', label: 'Balanced', icon: SlidersHorizontal },
  { value: 'explicit', label: 'Explicit', icon: Wrench },
];

const labelChoices = [
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature' },
  { value: 'docs', label: 'Docs' },
  { value: 'design', label: 'Design' },
  { value: 'performance', label: 'Performance' },
];

/** KF-59BF6C: whether the Popup Note example's Select carries its note. */
export type SelectPopupNoteSetting = 'shown' | 'hidden';
const POPUP_NOTE_INITIAL: SelectPopupNoteSetting = 'shown';
const POPUP_DEVICE_INITIAL = 'phone';
export const selectPopupNote =
  signal<SelectPopupNoteSetting>(POPUP_NOTE_INITIAL);
/** The Popup Note example's chosen device. */
export const popupNoteDevice = signal(POPUP_DEVICE_INITIAL);

const POPUP_NOTE_CHOICES: { value: SelectPopupNoteSetting; label: string }[] = [
  { value: 'shown', label: 'Shown' },
  { value: 'hidden', label: 'Hidden' },
];
const deviceChoices = [
  { value: 'phone', label: 'Phone', group: 'Handheld' },
  { value: 'tablet', label: 'Tablet', group: 'Handheld' },
  { value: 'laptop', label: 'Laptop', group: 'Desktop' },
];
const validationProject = signal('');
const projectChoices = [
  { value: 'design', label: 'Design' },
  { value: 'release', label: 'Release' },
];
const notificationProjects = [
  { value: 'design', label: 'Design Workspace', icon: Folder, badge: 0 },
  {
    value: 'release',
    label: 'Release',
    ariaLabel: 'Release, 2 pending notifications',
    icon: CircleAlert,
    iconName: 'circle-alert',
    color: uiColor('danger-on-quiet'),
    badge: 2,
    badgeTone: 'warning',
    badgeIcon: Bell,
  },
  {
    value: 'infrastructure',
    label: 'Cross-Project Infrastructure and Deployment',
    ariaLabel:
      'Cross-Project Infrastructure and Deployment, 152 pending notifications',
    icon: Folder,
    badge: 152,
    badgeTone: 'warning',
    badgeIcon: Bell,
  },
] satisfies readonly SelectChoice[];
const notificationProject = signal('release');

/** KF-M7XSVT: the Application Command example's milestones and value. */
const INITIAL_MILESTONES: readonly SelectChoice[] = [
  { value: 'beta', label: 'Beta' },
  { value: 'launch', label: 'Launch' },
];
const milestones = signal<readonly SelectChoice[]>(INITIAL_MILESTONES);
const milestone = signal('beta');
/** The dialog the Application Command example's command opens. */
export const SELECT_MILESTONE_DIALOG_ID = 'select-milestone-dialog';
/** The command the Application Command example's Select lists. */
export const NEW_MILESTONE_COMMAND = 'new-milestone';

/**
 * Add a milestone named `name` and select it, as the application does once
 * its creation dialog saves; false for a blank name.
 */
export function createSelectMilestone(name: string): boolean {
  const label = name.trim();
  if (!label) return false;
  const value = `milestone-${String(milestones.value.length + 1)}`;
  milestones.value = [...milestones.value, { value, label }];
  milestone.value = value;
  return true;
}

/** Return the Popup Note example to its documented state. */
export function resetSelectDemo(): void {
  selectPopupNote.value = POPUP_NOTE_INITIAL;
  popupNoteDevice.value = POPUP_DEVICE_INITIAL;
  validationProject.value = '';
  notificationProject.value = 'release';
  milestones.value = INITIAL_MILESTONES;
  milestone.value = 'beta';
}

/**
 * Apply a Select entry change (its settings pane, or the Popup Note
 * example's own choice); false when it is not one.
 */
export function applySelectSetting(
  name: string | null,
  value: string,
): boolean {
  if (name === 'select-popup-note') {
    const setting = POPUP_NOTE_CHOICES.find((choice) => choice.value === value);
    if (!setting) return false;
    selectPopupNote.value = setting.value;
    return true;
  }
  if (name === 'popup-note-device') {
    if (!deviceChoices.some((choice) => choice.value === value)) return false;
    popupNoteDevice.value = value;
    return true;
  }
  if (name === 'validation-project') {
    if (!projectChoices.some((choice) => choice.value === value)) return false;
    validationProject.value = value;
    return true;
  }
  if (name === 'select-milestone') {
    if (!milestones.value.some((choice) => choice.value === value))
      return false;
    milestone.value = value;
    return true;
  }
  if (name === 'notification-project') {
    if (!notificationProjects.some((choice) => choice.value === value))
      return false;
    notificationProject.value = value;
    return true;
  }
  return false;
}

/** The Select entry's catalog settings: the Popup Note example and a reset. */
export function SelectSettings() {
  return (
    <>
      <ListInsetControl sides="trl">
        <Select
          name="select-popup-note"
          label="Popup Note"
          value={selectPopupNote.value}
          choices={POPUP_NOTE_CHOICES}
        />
      </ListInsetControl>
      <ListInsetControl sides="trbl">
        <Button action="select-reset">Reset</Button>
      </ListInsetControl>
    </>
  );
}

export function SelectDemo() {
  return (
    <CatalogExampleStack rootAttributes={{ 'data-demo': 'select' }}>
      <CatalogExample label="Rendering Balance" align="inline-control">
        <List gap="xs">
          <Select<string>
            name="rendering-balance"
            value={selectedChoice.value}
            ariaLabel="Rendering Balance"
            choices={[
              {
                value: 'quiet',
                label: 'Quiet',
                icon: Bell,
                iconName: 'bell',
                color: uiColor('success-on-quiet'),
                group: 'Attention',
              },
              {
                value: 'balanced',
                label: 'Balanced',
                icon: SlidersHorizontal,
                iconName: 'sliders-horizontal',
                group: 'Attention',
              },
              {
                value: 'explicit',
                label: 'Explicit',
                icon: Wrench,
                iconName: 'wrench',
                group: 'Control',
                separatorBefore: true,
              },
            ]}
            renderSelected={(choice) => (
              <Row vAlign="middle">
                {choice.icon ? (
                  <LucideIcon
                    icon={choice.icon}
                    name={
                      choice.iconName ??
                      choice.label.toLowerCase().replaceAll(' ', '-')
                    }
                  />
                ) : null}
                <Text variant="span" wrap="nowrap">
                  {choice.label}
                </Text>
              </Row>
            )}
          />
          <Text tone="quiet" size="compact">
            Live value:{' '}
            <strong data-select-value>{selectedChoice.value}</strong>
          </Text>
        </List>
      </CatalogExample>
      <CatalogExample label="Validation" align="inline-control">
        <Select<string>
          name="validation-project"
          value={validationProject.value}
          label="Project"
          choices={projectChoices}
          placeholderText="Choose a project"
          hint="The project owns this step."
          error={
            validationProject.value
              ? undefined
              : 'Choose a project to continue.'
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Multiple Selection"
        note="Choosing toggles a check and keeps the popup open; click away or press Escape to close."
        align="inline-control"
      >
        <Select<string>
          name="ticket-labels"
          multiple
          value={ticketLabels.value}
          label="Labels"
          placeholderText="No labels"
          choices={labelChoices}
        />
      </CatalogExample>
      <CatalogExample
        label="Multiple Selection Actions"
        note="Select all includes enabled choices only; Clear reports an ordinary change. Unavailable choices remain visible with a reason."
        align="inline-control"
      >
        <Select<string>
          name="item-types"
          multiple
          value={itemTypes.value}
          label="Item Types"
          placeholderText="No types"
          selectAllLabel="Select all"
          clearLabel="Clear"
          choices={[
            { value: 'files', label: 'Files' },
            { value: 'windows', label: 'Windows' },
            {
              value: 'browsers',
              label: 'Web Browsers',
              disabled: true,
              disabledReason: 'Not yet supported',
            },
            { value: 'tabs', label: 'Tabs' },
          ]}
        />
      </CatalogExample>
      <CatalogExample
        label="Toolbar Filter"
        note="A multiple icon-only trigger keeps a fixed icon and counts the chosen filters; hover or keyboard focus shows a help tag with its name and chosen labels."
        align="inline-control"
      >
        <Toolbar
          label="Toolbar Filter"
          leading={
            <ToolbarControlGroup
              label="Label Filter"
              content="icon"
              focusRing="outline"
              single
            >
              <Select<string>
                name="ticket-label-filter"
                multiple
                value={ticketLabelFilter.value}
                ariaLabel="Filter by Label"
                presentation="toolbar-borderless"
                selectedPresentation="icon-only"
                triggerIcon={<LucideIcon icon={Funnel} name="funnel" />}
                focusRingOwner="group"
                choices={labelChoices}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Toolbar Filter Beside Actions"
        note="The pin button, filter, and menu each show their name as a help tag on hover or keyboard focus."
        align="inline-control"
      >
        <Toolbar
          label="Toolbar Filter Beside Actions"
          leading={
            <ToolbarControlGroup label="Ticket View">
              <ToolbarButton
                ariaLabel="Pin View"
                action="log-pin"
                icon={<LucideIcon icon={Pin} name="pin" />}
              />
              <Select<string>
                name="toolbar-ticket-label-filter"
                multiple
                value={ticketLabelFilter.value}
                ariaLabel="Filter by Label"
                presentation="toolbar-borderless"
                selectedPresentation="icon-only"
                triggerIcon={<LucideIcon icon={Funnel} name="funnel" />}
                choices={labelChoices}
              />
              <PopupMenu
                label="More Actions"
                icon={<LucideIcon icon={Ellipsis} name="ellipsis" />}
                items={[{ label: 'Archive', action: 'log-more' }]}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Accessible Name Without a Visible Label"
        align="inline-control"
      >
        <Select<string>
          name="plain-rendering-balance"
          value={selectedChoice.value}
          ariaLabel="Plain Rendering Balance"
          choices={[
            { value: 'quiet', label: 'Quiet' },
            { value: 'balanced', label: 'Balanced' },
            { value: 'explicit', label: 'Explicit' },
          ]}
        />
      </CatalogExample>
      <CatalogExample label="Visible Label" align="inline-control">
        <Select<string>
          name="labeled-rendering-balance"
          value={selectedChoice.value}
          label="Rendering Preference"
          triggerWidth="fill"
          hint="Controls how much rendering detail is shown."
          choices={[
            { value: 'quiet', label: 'Quiet' },
            { value: 'balanced', label: 'Balanced' },
            { value: 'explicit', label: 'Explicit' },
          ]}
        />
      </CatalogExample>
      <CatalogExample
        label="Compact Selected Text"
        align="inline-control"
        viewport={{
          tokens: {
            '--kui-select-selected-color': 'var(--kui-color-text-quiet)',
            '--kui-select-selected-font-size': 'var(--kui-font-2xs)',
            '--kui-select-selected-font-weight': '650',
          },
        }}
      >
        <Select<string>
          name="compact-workspace"
          value="long"
          ariaLabel="Workspace"
          presentation="toolbar-borderless"
          size="compact"
          triggerWidth="fit-content"
          maxTriggerWidth={remify(160)}
          choices={[{ value: 'long', label: 'A Very Long Workspace Name' }]}
          renderSelected={(choice) => (
            <Text variant="span" wrap="nowrap">
              {choice.label}
            </Text>
          )}
        />
      </CatalogExample>
      <CatalogExample
        label="Toolbar Icon"
        note="An icon-only trigger keeps its caret; a single group grows to fit both. Hover or keyboard focus shows a help tag with its name and current choice."
        align="inline-control"
      >
        <Toolbar
          label="Toolbar Icon"
          leading={
            <ToolbarControlGroup
              label="Rendering Mode"
              content="icon"
              focusRing="outline"
              single
            >
              <Select<string>
                name="toolbar-default-rendering-balance"
                value={selectedChoice.value}
                ariaLabel="Default Toolbar Rendering Balance"
                presentation="toolbar-borderless"
                selectedPresentation="icon-only"
                focusRingOwner="group"
                choices={toolbarChoices}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Round Toolbar Icon"
        note="An icon-only Select can omit its caret to match a round action trigger. The accessible name and current choice remain available on hover and focus."
        align="inline-control"
      >
        <Toolbar
          label="Round Toolbar Icon"
          leading={
            <ToolbarControlGroup
              label="Workspace Sort"
              content="icon"
              focusRing="outline"
              shape="pill"
              single
            >
              <Select<string>
                name="toolbar-round-rendering-balance"
                value={selectedChoice.value}
                ariaLabel="Workspace Sort"
                presentation="toolbar-borderless"
                selectedPresentation="icon-only"
                caret={false}
                focusRingOwner="group"
                choices={toolbarChoices}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Round Toolbar Custom Icon"
        note="A custom selected icon stays centered in the same caret-free round trigger."
        align="inline-control"
      >
        <Toolbar
          label="Round Toolbar Custom Icon"
          leading={
            <ToolbarControlGroup
              label="Custom Workspace Sort"
              content="icon"
              focusRing="outline"
              shape="pill"
              single
            >
              <Select<string>
                name="toolbar-round-custom-rendering-balance"
                value={selectedChoice.value}
                ariaLabel="Custom Workspace Sort"
                presentation="toolbar-borderless"
                selectedPresentation="icon-only"
                caret={false}
                focusRingOwner="group"
                renderSelected={(choice) => (
                  <LucideIcon
                    icon={choice.icon!}
                    name={choice.label.toLowerCase()}
                  />
                )}
                choices={toolbarChoices}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Popup Note"
        note="popupNote is quiet text below the choices, announced as the listbox's description. A toolbar Select has no room for a hint below its trigger. Hide it in the Settings pane."
        align="inline-control"
        rootAttributes={{ 'data-select-popup-note': '' }}
      >
        <Toolbar
          label="Preview Device"
          leading={
            <ToolbarControlGroup label="Preview Device" single>
              <Select<string>
                name="popup-note-device"
                value={popupNoteDevice.value}
                ariaLabel="Preview Device"
                presentation="toolbar-borderless"
                focusRingOwner="group"
                choices={deviceChoices}
                popupNote={
                  selectPopupNote.value === 'shown'
                    ? 'Touch input and the on-screen keyboard aren’t emulated.'
                    : undefined
                }
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Compact Toolbar Icon" align="inline-control">
        <Toolbar
          label="Compact Toolbar Icon"
          leading={
            <ToolbarControlGroup
              label="Rendering Mode"
              size="compact"
              content="icon"
              focusRing="outline"
              single
            >
              <Select<string>
                name="toolbar-rendering-balance"
                value={selectedChoice.value}
                ariaLabel="Toolbar Rendering Balance"
                presentation="toolbar-borderless"
                size="compact"
                selectedPresentation="icon-only"
                focusRingOwner="group"
                choices={toolbarChoices}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Long Options Within Viewport"
        align="inline-control"
      >
        <Toolbar
          label="Long Options Within Viewport"
          trailing={
            <ToolbarControlGroup
              label="Project Attention"
              size="compact"
              content="icon"
              single
            >
              <Select<string>
                name="viewport-attention"
                value={selectedChoice.value}
                ariaLabel="Project Attention"
                presentation="toolbar-borderless"
                size="compact"
                selectedPresentation="icon-only"
                focusRingOwner="group"
                choices={[
                  { value: 'quiet', label: 'Quiet', icon: Bell },
                  {
                    value: 'balanced',
                    label:
                      'Attention Needed for Project Configuration and Deployment Settings',
                    icon: SlidersHorizontal,
                  },
                  { value: 'explicit', label: 'Explicit', icon: Wrench },
                ]}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Application Command"
        note="A command below the choices is not a value: New milestone… closes the popup and opens the application's dialog without changing the selection. Only Create adds the milestone and selects it; Cancel keeps the previous value."
        align="inline-control"
      >
        <Select<string>
          name="select-milestone"
          label="Milestone"
          value={milestone.value}
          choices={milestones.value}
          commands={[
            {
              command: NEW_MILESTONE_COMMAND,
              label: 'New milestone…',
              icon: Plus,
            },
          ]}
        />
        <DialogSurface
          id={SELECT_MILESTONE_DIALOG_ID}
          label="New Milestone"
          size="small"
          footer={
            <>
              <Button rootAttributes={{ 'data-dialog-close': '' }}>
                Cancel
              </Button>
              <Button tone="brand" action="create-select-milestone">
                Create
              </Button>
            </>
          }
        >
          <TextField
            name="select-milestone-name"
            label="Name"
            placeholder="Release candidate"
            autocomplete="off"
            autofocus
          />
        </DialogSurface>
      </CatalogExample>
      <CatalogExample label="Project Notifications" align="inline-control">
        <Toolbar
          label="Project Notifications"
          leading={
            <ToolbarControlGroup label="Project" size="compact" single>
              <Select<string>
                name="notification-project"
                ariaLabel="Choose Project"
                presentation="toolbar-borderless"
                size="compact"
                labelMaxWidth={160}
                value={notificationProject.value}
                choices={notificationProjects}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Navigation Label" align="inline-control">
        <Select<string>
          name="navigation-rendering-balance"
          value={selectedChoice.value}
          ariaLabel="Navigation Rendering Balance"
          presentation="navigation"
          triggerWidth="max-content"
          size="compact"
          labelMaxWidth={120}
          choices={[
            { value: 'quiet', label: 'Quiet Navigation Workspace' },
            {
              value: 'balanced',
              label: 'Balanced Navigation Workspace',
            },
            { value: 'explicit', label: 'Explicit Navigation Workspace' },
          ]}
        />
      </CatalogExample>
      <CatalogExample
        label="View Title"
        note="The 36px title trigger starts flush, keeps its caret beside the name, and draws focus inside clipped panels."
        viewport={{ width: 'compact' }}
      >
        <List
          gap="none"
          rootAttributes={{ 'data-demo-section': 'select-view-title' }}
        >
          <Toolbar
            leading={
              <ToolbarControlGroup appearance="borderless" single>
                <Select<string>
                  name="view-title-demo"
                  value={selectViewTitle.value}
                  ariaLabel="Ticket View"
                  presentation="title"
                  focusRingInset
                  choices={[
                    { value: 'queue', label: 'Queue' },
                    { value: 'active', label: 'Active' },
                    { value: 'archive', label: 'Archive' },
                  ]}
                />
              </ToolbarControlGroup>
            }
          />
          <List gap="none">
            <ListItem
              label="Review Incoming Tickets"
              action="select-demo-ticket"
            />
            <ListItem label="Check Assigned Work" action="select-demo-ticket" />
          </List>
        </List>
      </CatalogExample>
      <CatalogExample
        label="Inline Status Badge"
        note="The selected badge supplies the whole closed trigger box; focus and the listbox remain Select-owned."
        align="inline-control"
      >
        <Select<string>
          name="inline-status"
          value={selectedChoice.value}
          ariaLabel="Status"
          presentation="inline"
          caret={false}
          choices={toolbarChoices}
          renderSelected={(choice) => (
            <Badge tone="success" size="compact">
              {choice.label}
            </Badge>
          )}
        />
      </CatalogExample>
      <CatalogExample
        label="Placeholder"
        note="Loading renders a static, inert box in place of the interactive control."
        align="inline-control"
      >
        <Select
          name="select-placeholder"
          value=""
          label="Rendering Balance"
          ariaLabel="Rendering Balance"
          hint="Loading selection options."
          choices={[]}
          placeholder
        />
      </CatalogExample>
    </CatalogExampleStack>
  );
}
