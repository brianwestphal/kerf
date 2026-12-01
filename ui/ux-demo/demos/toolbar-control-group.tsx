import { BackdropImage } from '@kerfjs/ui/backdrop-image';
import { Button } from '@kerfjs/ui/button';
import { CatalogExample, CatalogExampleStack } from '@kerfjs/ui/catalog';
import { ContentItem } from '@kerfjs/ui/content-item';
import { remify, uiColor } from '@kerfjs/ui/css-values';
import { List } from '@kerfjs/ui/list';
import { LucideIcon } from '@kerfjs/ui/lucide-icon';
import { Pane } from '@kerfjs/ui/pane';
import { PopupMenu } from '@kerfjs/ui/popup-menu';
import { SearchField } from '@kerfjs/ui/search-field';
import { SegmentedControl } from '@kerfjs/ui/segmented-control';
import { Select } from '@kerfjs/ui/select';
import { Toolbar } from '@kerfjs/ui/toolbar';
import {
  ToolbarActionLink,
  ToolbarButton,
  ToolbarControlGroup,
} from '@kerfjs/ui/toolbar-control-group';
import { ToolbarText } from '@kerfjs/ui/toolbar-text';
import {
  ArrowDownAZ,
  Bell,
  Bot,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Ellipsis,
  ExternalLink,
  EyeOff,
  Flag,
  GitCompare,
  Inbox,
  List as ListIcon,
  PanelLeftOpen,
  Pin,
  Settings,
  Share2,
  Star,
} from 'lucide';

import { SKYLINE, svgUrl } from '../components/sample-artwork.js';
import {
  toolbarAvatarChoice,
  toolbarChoice,
  toolbarGroupBusy,
  toolbarGroupSearchOpen,
  toolbarGroupShape,
  toolbarSort,
  toolbarStackSearchOpen,
} from './state.js';

const profileImageUrl = new URL(
  '../../../assets/logo.svg?no-inline',
  import.meta.url,
).href;

const sortChoices = [
  { value: 'recent', label: 'Recently Updated', icon: CalendarClock },
  { value: 'priority', label: 'Priority', icon: Flag },
  { value: 'title', label: 'Title', icon: ArrowDownAZ },
];

export function ToolbarControlGroupDemo() {
  const shape = toolbarGroupShape.value;
  return (
    <CatalogExampleStack
      label="ToolbarControlGroup Demo"
      rootAttributes={{ 'data-demo': 'toolbar-control-group' }}
    >
      <CatalogExample label="Centered Actions" viewport={{ width: 'sidebar' }}>
        <ToolbarControlGroup
          label="File Actions"
          sizing="fill"
          placement="center"
          overflow="wrap"
          shape="rounded"
        >
          <ToolbarButton
            ariaLabel="Pin"
            icon={<LucideIcon icon={Pin} name="pin" />}
          />
          <ToolbarButton
            ariaLabel="Star"
            icon={<LucideIcon icon={Star} name="star" />}
          />
          <ToolbarButton
            ariaLabel="Share"
            icon={<LucideIcon icon={Share2} name="share-2" />}
          />
          <ToolbarButton
            ariaLabel="Compare"
            icon={<LucideIcon icon={GitCompare} name="git-compare" />}
          />
          <ToolbarButton
            ariaLabel="Settings"
            icon={<LucideIcon icon={Settings} name="settings" />}
          />
        </ToolbarControlGroup>
      </CatalogExample>
      <CatalogExample
        label="Icon Tile Tones"
        note="A contained single group with a direct decorative icon can use a quiet semantic tileTone. Interactive groups retain their control chrome."
        align="inline-control"
        rootAttributes={{ 'data-demo-section': 'icon-tile-tones' }}
      >
        {(['neutral', 'brand', 'success', 'warning', 'danger'] as const).map(
          (tileTone) => {
            const tone = tileTone.charAt(0).toUpperCase() + tileTone.slice(1);
            return (
              <Toolbar
                label={`${tone} Heading`}
                leading={
                  <>
                    <ToolbarControlGroup
                      single
                      tileTone={tileTone}
                      shape={shape}
                      label={`${tone} Icon Tile`}
                    >
                      <LucideIcon icon={Settings} name="settings" />
                    </ToolbarControlGroup>
                    <ToolbarText text={`${tone} Heading Identity`} />
                  </>
                }
              />
            );
          },
        )}
      </CatalogExample>
      <CatalogExample
        label="Shape"
        note={
          <>
            Groups are <code>pill</code>-shaped by default; switch every example
            below to the softer <code>rounded</code> rectangle.
          </>
        }
        align="inline-control"
      >
        <Toolbar
          label="Shape"
          leading={
            <ToolbarControlGroup>
              <SegmentedControl
                id="toolbar-group-shape"
                label="Group Shape"
                value={shape}
                action="select-segment-demo"
                appearance="toolbar"
                shape="pill"
                size="compact"
                choices={[
                  { value: 'pill', label: 'Pill' },
                  { value: 'rounded', label: 'Rounded' },
                ]}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Corner Count"
        note={
          <>
            A ToolbarButton <code>badge</code> pins a count, short text, or a
            dot over the button's top-trailing corner, ringed against the group.
            A count of 0 shows nothing and a count past <code>badgeMax</code>{' '}
            (99) shows 99+. The badge is decorative: the button's{' '}
            <code>ariaLabel</code> names the count.
          </>
        }
        align="inline-control"
        rootAttributes={{ 'data-demo-section': 'corner-count' }}
      >
        {(['default', 'compact'] as const).map((size) => (
          <Toolbar
            label={size === 'compact' ? 'Compact Corner Count' : 'Corner Count'}
            leading={
              <ToolbarControlGroup
                shape={shape}
                size={size}
                label={size === 'compact' ? 'Compact Workspace' : 'Workspace'}
                rootAttributes={{ 'data-demo-corner-count': size }}
              >
                <ToolbarButton
                  ariaLabel="Inbox"
                  action="log-more"
                  icon={<LucideIcon icon={Inbox} name="inbox" />}
                  badge={0}
                  rootAttributes={{ 'data-demo-badge-count': '0' }}
                />
                <ToolbarButton
                  ariaLabel="Workers, 2 live"
                  title="2 workers live"
                  action="log-more"
                  icon={<LucideIcon icon={Bot} name="bot" />}
                  badge={2}
                  badgeTone="info"
                  rootAttributes={{ 'data-demo-badge-count': '2' }}
                />
                <ToolbarButton
                  ariaLabel="Alerts, 128 unread"
                  title="128 unread alerts"
                  action="log-more"
                  icon={<LucideIcon icon={Bell} name="bell" />}
                  badge={128}
                  rootAttributes={{ 'data-demo-badge-count': '99+' }}
                />
                <ToolbarButton
                  ariaLabel="Hidden Workspaces, new"
                  action="log-more"
                  icon={<LucideIcon icon={EyeOff} name="eye-off" />}
                  badge
                  badgeTone="warning"
                  rootAttributes={{ 'data-demo-badge-count': 'dot' }}
                />
              </ToolbarControlGroup>
            }
          />
        ))}
      </CatalogExample>
      <CatalogExample label="Segmented Choices" align="inline-control">
        <Toolbar
          label="Segmented Choices"
          leading={
            <ToolbarControlGroup shape={shape}>
              <SegmentedControl
                id="toolbar-view"
                label="View Mode"
                value={toolbarChoice.value}
                action="select-segment-demo"
                appearance="toolbar"
                shape="pill"
                size="compact"
                choices={[
                  {
                    value: 'list',
                    label: 'List View',
                    content: <LucideIcon icon={ListIcon} name="list" />,
                  },
                  {
                    value: 'columns',
                    label: 'Columns View',
                    content: <LucideIcon icon={Columns3} name="columns-3" />,
                  },
                  {
                    value: 'settings',
                    label: 'Settings View',
                    content: <LucideIcon icon={Settings} name="settings" />,
                  },
                ]}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Popup Menu" align="inline-control">
        <Toolbar
          label="Popup Menu"
          leading={
            <ToolbarControlGroup
              single
              shape={shape}
              nestedDropdown
              menuInset="compact"
            >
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
      <CatalogExample label="Popup Menu (Icon Only)" align="inline-control">
        <Toolbar
          label="Popup Menu (Icon Only)"
          leading={
            <ToolbarControlGroup
              single
              shape={shape}
              nestedDropdown
              menuInset="compact"
            >
              <PopupMenu
                label="Sort Direction"
                icon={<LucideIcon icon={ArrowDownAZ} name="arrow-down-a-z" />}
                caret={false}
                items={[
                  { label: 'Recently Updated', action: 'sort-recent' },
                  { label: 'Priority', action: 'sort-priority' },
                ]}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Action Link" align="inline-control">
        <Toolbar
          label="Action Link"
          leading={
            <ToolbarControlGroup content="mixed" shape={shape} single>
              <ToolbarActionLink
                href="https://github.com/brianwestphal/kerf"
                label="Repository"
                external
                icon={<LucideIcon icon={ExternalLink} name="external-link" />}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Button Group"
        note="Name an icon-only button with aria-label (ToolbarButton's ariaLabel); hover or keyboard focus shows that name as a help tag."
        align="inline-control"
      >
        <Toolbar
          label="Button Group"
          leading={
            <ToolbarControlGroup label="View Actions" shape={shape}>
              <ToolbarButton
                ariaLabel="Favorite View"
                action="log-favorite"
                icon={<LucideIcon icon={Star} name="star" />}
              />
              <ToolbarButton
                ariaLabel="More Actions"
                action="log-more"
                icon={<LucideIcon icon={Ellipsis} name="ellipsis" />}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Select Beside Actions"
        note="An icon-only Select shares the group's inset, hover, and per-control focus ring with its sibling buttons."
        align="inline-control"
      >
        <Toolbar
          label="Select Beside Actions"
          leading={
            <ToolbarControlGroup label="Ticket View" shape={shape}>
              <ToolbarButton
                ariaLabel="Pin View"
                action="log-pin"
                pressed
                icon={<LucideIcon icon={Pin} name="pin" />}
              />
              <Select<string>
                name="toolbar-group-sort"
                value={toolbarSort.value}
                ariaLabel="Sort Tickets"
                presentation="toolbar-borderless"
                selectedPresentation="icon-only"
                choices={sortChoices}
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
      <CatalogExample label="Single Button" align="inline-control">
        <Toolbar
          label="Single Button"
          leading={
            <ToolbarControlGroup single shape={shape}>
              <ToolbarButton
                ariaLabel="Pin View"
                action="log-pin"
                icon={<LucideIcon icon={Pin} name="pin" />}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Busy Action"
        note="The original action keeps its size while inert; a status announces the work. A labeled group hides its text under the spinner too."
        align="inline-control"
      >
        <Toolbar
          label="Busy Action"
          leading={
            <>
              <ToolbarControlGroup
                single
                shape={shape}
                busy={toolbarGroupBusy.value}
                busyLabel="Running pricing check"
              >
                <ToolbarButton
                  ariaLabel="Run Pricing Check"
                  action="log-pricing-check"
                  icon={<LucideIcon icon={GitCompare} name="git-compare" />}
                />
              </ToolbarControlGroup>
              <ToolbarControlGroup
                single
                content="mixed"
                shape={shape}
                busy={toolbarGroupBusy.value}
                busyLabel="Running pricing check"
              >
                <ToolbarButton
                  action="log-pricing-check"
                  icon={<LucideIcon icon={GitCompare} name="git-compare" />}
                >
                  Price Check
                </ToolbarButton>
              </ToolbarControlGroup>
            </>
          }
          trailing={
            <Button emphasis="secondary" action="toggle-toolbar-group-busy">
              {`${toolbarGroupBusy.value ? 'Finish' : 'Start'} pricing check`}
            </Button>
          }
        />
      </CatalogExample>
      <CatalogExample label="Borderless Group" align="inline-control">
        <Toolbar
          label="Borderless Group"
          leading={
            <ToolbarControlGroup appearance="borderless" single shape={shape}>
              <ToolbarButton
                ariaLabel="Show Sidebar"
                action="log-sidebar"
                icon={
                  <LucideIcon icon={PanelLeftOpen} name="panel-left-open" />
                }
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Push Button, Resting" align="inline-control">
        <Toolbar
          label="Push Button, Resting"
          leading={
            <ToolbarControlGroup buttonAppearance="push" single shape={shape}>
              <ToolbarButton
                ariaLabel="Resting Comparison"
                action="log-resting"
                pressed={false}
                icon={<LucideIcon icon={GitCompare} name="git-compare" />}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Push Button, Pressed" align="inline-control">
        <Toolbar
          label="Push Button, Pressed"
          leading={
            <ToolbarControlGroup buttonAppearance="push" single shape={shape}>
              <ToolbarButton
                ariaLabel="Pressed Comparison"
                action="log-pressed"
                pressed
                icon={<LucideIcon icon={GitCompare} name="git-compare" />}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Pop Selected Tone" align="inline-control">
        <Toolbar
          label="Pop Selected Tone"
          leading={
            <ToolbarControlGroup
              label="Featured Action"
              selectedChrome="filled"
              selectedTone="pop"
              shape={shape}
            >
              <ToolbarButton
                ariaLabel="Featured"
                action="log-featured"
                pressed
                icon={<LucideIcon icon={Star} name="star" />}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Icon-State Toggle"
        note='The filled star already shows the pressed state, so selectedChrome="none" on that one button keeps it from painting selected chrome; selectedChrome="none" on the group does the same for every button.'
        align="inline-control"
      >
        <Toolbar
          label="Icon-State Toggle"
          leading={
            <ToolbarControlGroup label="Ticket Actions" shape={shape}>
              <ToolbarButton
                ariaLabel="Up Next"
                pressed
                selectedChrome="none"
                action="log-up-next"
                icon={<LucideIcon icon={Star} name="star" appearance="solid" />}
              />
              <ToolbarButton
                ariaLabel="Share"
                action="log-share"
                icon={<LucideIcon icon={Share2} name="share-2" />}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Dark Group" align="inline-control">
        <Toolbar
          label="Dark Group"
          leading={
            <ToolbarControlGroup
              label="Dark Navigation"
              tone="dark"
              shape={shape}
            >
              <ToolbarButton
                ariaLabel="Previous"
                action="log-previous"
                icon={<LucideIcon icon={ChevronLeft} name="chevron-left" />}
              />
              <ToolbarButton
                ariaLabel="Next"
                action="log-next"
                icon={<LucideIcon icon={ChevronRight} name="chevron-right" />}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Glass Material"
        note={
          <>
            <code>material="glass"</code> paints a group on the translucent,
            blurred chrome material with a specular edge, for controls floating
            over imagery or a clear toolbar. Controls keep the normal text color
            so they stay legible over any content, in both color schemes; the
            fill turns opaque under reduced transparency or increased contrast.
            Here the groups sit in a clear Pane header over artwork; scroll to
            pass content beneath them.
          </>
        }
        align="none"
        rootAttributes={{ 'data-demo-section': 'glass-material' }}
        viewport={{
          layout: 'grid',
          width: 'medium',
          height: 'medium',
          frame: 'solid',
          overflow: 'hidden',
        }}
      >
        <Pane
          label="Glass Over Artwork"
          headerPresentation="clear"
          scrollEdge="material"
          header={
            <Toolbar
              label="Glass Controls"
              leading={
                <ToolbarControlGroup
                  label="Glass Navigation"
                  material="glass"
                  shape={shape}
                >
                  <ToolbarButton
                    ariaLabel="Earlier Photo"
                    action="log-previous"
                    icon={<LucideIcon icon={ChevronLeft} name="chevron-left" />}
                  />
                  <ToolbarButton
                    ariaLabel="Later Photo"
                    action="log-next"
                    icon={
                      <LucideIcon icon={ChevronRight} name="chevron-right" />
                    }
                  />
                </ToolbarControlGroup>
              }
              trailing={
                <ToolbarControlGroup
                  label="Glass Share"
                  material="glass"
                  single
                  shape={shape}
                >
                  <ToolbarButton
                    ariaLabel="Share Photo"
                    action="log-share"
                    icon={<LucideIcon icon={Share2} name="share-2" />}
                  />
                </ToolbarControlGroup>
              }
            />
          }
        >
          <BackdropImage
            src={svgUrl(SKYLINE)}
            alt=""
            height={remify(200)}
            fadeTo={uiColor('surface')}
            underChrome
          >
            {[
              'Coastal Ridge',
              'Harbor Lights',
              'Northbound',
              'Glass Coast',
            ].map((title) => (
              <ContentItem>{title}</ContentItem>
            ))}
          </BackdropImage>
        </Pane>
      </CatalogExample>
      <CatalogExample label="Compact Mixed Controls" align="inline-control">
        <Toolbar
          label="Compact Mixed Controls"
          leading={
            <ToolbarControlGroup
              label="Compact Formatting"
              size="compact"
              content="mixed"
              nestedDropdown
              shape={shape}
            >
              <ToolbarButton
                pressed
                icon={<LucideIcon icon={Star} name="star" />}
              >
                Favorite
              </ToolbarButton>
              <PopupMenu text="More" items={[{ label: 'Archive' }]} />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Avatar Profile" align="inline-control">
        <Toolbar
          label="Avatar Profile"
          leading={
            <ToolbarControlGroup
              label="Profile"
              content="avatar"
              selectedTone="neutral"
              scrim
              single
              shape={shape}
              avatarImage={profileImageUrl}
            >
              <ToolbarButton ariaLabel="Open Brian Profile" />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample label="Avatar Selection" align="inline-control">
        <Toolbar
          label="Avatar Selection"
          leading={
            <ToolbarControlGroup
              label="Profile View"
              content="avatar"
              selectedTone="neutral"
              avatarImage={profileImageUrl}
              shape={shape}
            >
              <ToolbarButton
                ariaLabel="Primary Profile"
                pressed={toolbarAvatarChoice.value === 'primary'}
                action="select-avatar-demo"
                rootAttributes={{ 'data-avatar-value': 'primary' }}
              />
              <ToolbarButton
                ariaLabel="Secondary Profile"
                pressed={toolbarAvatarChoice.value === 'secondary'}
                action="select-avatar-demo"
                rootAttributes={{ 'data-avatar-value': 'secondary' }}
              />
            </ToolbarControlGroup>
          }
        />
      </CatalogExample>
      <CatalogExample
        label="Collapsible Search"
        note={
          <>
            An empty, unfocused search collapses to one iconic control in the
            group; activating it expands the group to reveal the editor, and it
            re-collapses when focus leaves while empty.{' '}
            <code>wireSearchFields</code> manages the expand/collapse/focus. Set{' '}
            <code>expandedOverflow="visible"</code>
            when app-owned suggestions, date pickers, or help surfaces must
            extend below the group; the group remains their positioning anchor.
          </>
        }
        align="inline-control"
        viewport={{ width: 'compact' }}
      >
        <List
          gap="none"
          rootAttributes={{ 'data-demo-section': 'toolbar-group-search' }}
        >
          <Toolbar
            label="Collapsible Search"
            leading={
              <ToolbarControlGroup
                shape={shape}
                content="search"
                focusRing="halo"
                expandedOverflow="visible"
                expanded={toolbarGroupSearchOpen.value}
                single={!toolbarGroupSearchOpen.value}
              >
                <SearchField
                  id="toolbar-group-search"
                  label="Search Views"
                  collapsible
                  expanded={toolbarGroupSearchOpen.value}
                  presentation="toolbar-group"
                  placeholder="Search views"
                  expandLabel="Open search"
                />
              </ToolbarControlGroup>
            }
          />
        </List>
      </CatalogExample>
      <CatalogExample
        label="Wrapping Zone Sizing"
        note="The first search grows from a 19rem basis. In the rail example, the collapsed search sits after Sort at the row's end, then expands onto a full row with a downward entrance."
        align="none"
        viewport={{ width: 'full' }}
      >
        <List
          gap="none"
          rootAttributes={{ 'data-demo-section': 'toolbar-group-sizing' }}
        >
          <Toolbar
            responsive="stack"
            trailing={
              <>
                <ToolbarControlGroup
                  content="search"
                  sizing="grow"
                  growBasis="19rem"
                  expanded
                  single
                  label="Search"
                >
                  <SearchField
                    id="toolbar-group-grow-search"
                    label="Search Tickets"
                    collapsible
                    expanded
                    presentation="toolbar-group"
                    placeholder="Search tickets"
                  />
                </ToolbarControlGroup>
                <ToolbarControlGroup label="View" single>
                  <ToolbarButton
                    ariaLabel="List View"
                    icon={<LucideIcon icon={ListIcon} name="list" />}
                  />
                </ToolbarControlGroup>
                <ToolbarControlGroup label="Sort" single>
                  <ToolbarButton
                    ariaLabel="Sort Tickets"
                    icon={
                      <LucideIcon icon={ArrowDownAZ} name="arrow-down-a-z" />
                    }
                  />
                </ToolbarControlGroup>
              </>
            }
          />
          <Toolbar
            responsive="stack"
            trailing={
              <>
                <ToolbarControlGroup sizing="fill" label="Rail View">
                  <SegmentedControl
                    id="toolbar-group-fill-view"
                    label="Rail View"
                    value="list"
                    action="select-segment-demo"
                    appearance="toolbar"
                    choices={[
                      { value: 'list', label: 'List' },
                      { value: 'board', label: 'Board' },
                    ]}
                  />
                </ToolbarControlGroup>
                <ToolbarControlGroup label="Sort" single>
                  <ToolbarButton
                    ariaLabel="Sort Tickets"
                    icon={
                      <LucideIcon icon={ArrowDownAZ} name="arrow-down-a-z" />
                    }
                  />
                </ToolbarControlGroup>
                <ToolbarControlGroup
                  content="search"
                  visibility="hide-collapsed-tiny"
                  sizing={toolbarStackSearchOpen.value ? 'fill' : 'content'}
                  placement="end"
                  expanded={toolbarStackSearchOpen.value}
                  single={!toolbarStackSearchOpen.value}
                  label="Search"
                >
                  <SearchField
                    id="toolbar-stack-search"
                    label="Search Tickets"
                    collapsible
                    expanded={toolbarStackSearchOpen.value}
                    fill={toolbarStackSearchOpen.value}
                    presentation="toolbar-group"
                    expandLabel="Open search"
                    placeholder="Search tickets"
                  />
                </ToolbarControlGroup>
              </>
            }
          />
        </List>
      </CatalogExample>
    </CatalogExampleStack>
  );
}
