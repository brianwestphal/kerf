# Public API signatures for the UI authoring corpus

Generated from emitted declarations for `@kerfjs/ui@5.0.0` and `kerfjs@5.0.0-beta.105`. This bounded reference covers only APIs used by the seven-task corpus. It is interface evidence, not an implementation or runtime guarantee.

## `@kerfjs/ui/css-values`

```ts
declare const cssValueBrand: unique symbol;
declare const cssLengthBrand: unique symbol;
declare const cssLengthExpressionBrand: unique symbol;
declare const cssFlexBrand: unique symbol;
declare const cssColorBrand: unique symbol;
declare const cssForegroundColorBrand: unique symbol;
/**
 * A complete typed CSS value minted by a property-specific Kerf UI builder.
 *
 * This brand is an authoring correctness aid, not a sanitizer or security
 * boundary. Prefer the narrower property grammar, such as {@link CssLength},
 * whenever one is available.
 */
type CssValue = string & {
    readonly [cssValueBrand]: 'CssValue';
};
/**
 * A complete CSS length-percentage value suitable for dimension-valued UI
 * props. Despite the concise name, percentages are intentionally included.
 */
type CssLength = CssValue & {
    readonly [cssLengthBrand]: 'CssLength';
};
/**
 * An incomplete arithmetic expression. Wrap it with {@link calc} before
 * passing it to a prop that accepts {@link CssLength}.
 */
type CssLengthExpression = string & {
    readonly [cssLengthExpressionBrand]: 'CssLengthExpression';
};
/** A complete CSS `flex` shorthand. It is not interchangeable with a length. */
type CssFlex = CssValue & {
    readonly [cssFlexBrand]: 'CssFlex';
};
/** A complete CSS color value. It is not interchangeable with a length. */
type CssColor = CssValue & {
    readonly [cssColorBrand]: 'CssColor';
};
/**
 * A complete CSS color meant to paint a foreground: text or an icon drawn over
 * a surface. Mint it with {@link uiColor} and a foreground token name
 * ({@link UiForegroundColorName}) or with {@link foregroundColorVar}. It is a
 * {@link CssColor}, but a plain `CssColor` is not a foreground color: fill,
 * border, and surface tokens are pale backgrounds that leave a foreground
 * nearly invisible.
 */
type CssForegroundColor = CssColor & {
    readonly [cssForegroundColorBrand]: 'CssForegroundColor';
};
type CssFlexKeyword = 'none' | 'auto' | 'initial';
type CssFlexBasis = CssLength | 'auto' | 'content' | 'min-content' | 'max-content' | 'fit-content';
type CssSizeKeyword = 'auto' | 'min-content' | 'max-content' | 'fit-content';
/** A complete width/height value accepted by dimension-valued UI props. */
type CssSize = CssLength | CssSizeKeyword;
declare const uiColorNames: readonly ["brand-border-loud", "brand-border-normal", "brand-border-quiet", "brand-fill-loud", "brand-fill-normal", "brand-fill-quiet", "brand-on-fill", "brand-on-loud", "brand-on-normal", "brand-on-quiet", "danger-border-loud", "danger-border-normal", "danger-border-quiet", "danger-fill-loud", "danger-fill-normal", "danger-fill-quiet", "danger-on-fill", "danger-on-loud", "danger-on-normal", "danger-on-quiet", "neutral-border-loud", "neutral-border-normal", "neutral-border-quiet", "neutral-fill-loud", "neutral-fill-normal", "neutral-fill-quiet", "neutral-on-loud", "neutral-on-normal", "neutral-on-quiet", "pop-border-loud", "pop-border-normal", "pop-border-quiet", "pop-fill-loud", "pop-fill-normal", "pop-fill-quiet", "pop-on-fill", "pop-on-loud", "pop-on-normal", "pop-on-quiet", "success-border-loud", "success-border-normal", "success-border-quiet", "success-fill-loud", "success-fill-normal", "success-fill-quiet", "success-on-fill", "success-on-loud", "success-on-normal", "success-on-quiet", "surface", "surface-lowered", "surface-raised", "text", "text-link", "text-quiet", "warning-border-loud", "warning-border-normal", "warning-border-quiet", "warning-fill-loud", "warning-fill-normal", "warning-fill-quiet", "warning-on-fill", "warning-on-loud", "warning-on-normal", "warning-on-quiet"];
/** Names of the public `--kui-color-*` semantic tokens. */
type UiColorName = (typeof uiColorNames)[number];
/** The semantic tokens that paint a foreground: the `*-on-*` and text roles. */
type UiForegroundColorName = Extract<UiColorName, `${string}-on-${string}` | 'text' | 'text-quiet' | 'text-link'>;
/** Kerf UI's complete spacing-token vocabulary. `s` and `xl` are exceptions. */
type UiSpaceName = 'none' | '2xs' | 'xs' | 's' | 'm' | 'l' | 'xl';
/** A token or complete typed length for one gap axis. */
type UiGapValue = UiSpaceName | CssLength;
/** A shared gap or independent column and row gaps. */
type UiGap = UiGapValue | Readonly<{
    column: UiGapValue;
    row: UiGapValue;
}>;
/** Create a complete pixel length. */
declare function px(value: number): CssLength;
/** Create a complete root-font-relative length. */
declare function rem(value: number): CssLength;
/** Converts a pixel value into rem units by dividing by 16. */
declare function remify(value: number): CssLength;
/** Create a complete current-font-relative length. */
declare function em(value: number): CssLength;
/** Create a complete percentage length. */
declare function pct(value: number): CssLength;
/** Resolve a Kerf UI spacing step to its public custom property. */
declare function space(name: UiSpaceName): CssLength;
/**
 * Reference an application-owned custom property whose contract is a CSS
 * length-percentage. The deliberately narrow name grammar keeps this helper
 * from becoming an arbitrary CSS-string constructor.
 */
declare function lengthVar(name: `--${string}`, fallback?: CssLength): CssLength;
/** Combine two or more complete lengths into a non-standalone sum. */
declare function plus(first: CssLength, second: CssLength, ...rest: readonly CssLength[]): CssLengthExpression;
/** Turn a typed length expression into a complete CSS `calc()` value. */
declare function calc(expression: CssLengthExpression): CssLength;
/** Build a complete, structured CSS flex shorthand. */
declare function flex(grow: number, shrink?: number, basis?: CssFlexBasis): CssFlex;
/**
 * The brand {@link uiColor} returns for a token name: a
 * {@link CssForegroundColor} for a foreground token, otherwise a plain
 * {@link CssColor}.
 */
type UiColor<Name extends UiColorName> = Name extends UiForegroundColorName ? CssForegroundColor : CssColor;
/**
 * Resolve a public Kerf UI semantic color token. A foreground token name
 * (`success-on-quiet`, `text-quiet`, …) returns a {@link CssForegroundColor};
 * any other token returns a plain {@link CssColor}.
 */
declare function uiColor<Name extends UiColorName>(name: Name): UiColor<Name>;
/** Reference an application-owned custom property whose contract is a color. */
declare function colorVar(name: `--${string}`, fallback?: CssColor): CssColor;
/**
 * Reference an application-owned custom property whose contract is a
 * foreground color (text or an icon over a surface). Use it where a prop
 * accepts only {@link CssForegroundColor}, such as `SelectChoice.color`.
 */
declare function foregroundColorVar(name: `--${string}`, fallback?: CssForegroundColor): CssForegroundColor;
/**
 * Use an application-chosen CSS color for foreground content. The browser
 * resolves the color syntax; this checks only that it is one declaration value.
 */
declare function foregroundColor(value: string): CssForegroundColor;
/**
 * Use an application-chosen CSS color as a fill: a `ChoiceChips` swatch, a list
 * row's `iconTile` color, or any other prop that takes a plain
 * {@link CssColor}. It returns a `CssColor`, not a {@link CssForegroundColor},
 * so a fill literal cannot reach a prop that paints text or an icon. The browser
 * resolves the color syntax; this checks only that it is one declaration value.
 */
declare function fillColor(value: string): CssColor;

export { type CssColor, type CssFlex, type CssFlexBasis, type CssFlexKeyword, type CssForegroundColor, type CssLength, type CssLengthExpression, type CssSize, type CssSizeKeyword, type CssValue, type UiColor, type UiColorName, type UiForegroundColorName, type UiGap, type UiGapValue, type UiSpaceName, calc, colorVar, em, fillColor, flex, foregroundColor, foregroundColorVar, lengthVar, pct, plus, px, rem, remify, space, uiColor };
```

## `@kerfjs/ui/disclosure-arrow`

```ts
import { SafeHtml } from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength } from './css-values.js';

type DisclosureDirection = 'up' | 'down' | 'left' | 'right';
interface DisclosureArrowProps {
    open: boolean;
    openDirection?: DisclosureDirection;
    closedDirection?: DisclosureDirection;
    /** Replacement icons should use right as their unrotated orientation. */
    icon?: SafeHtml;
    /** Typed box size for the square visual. Default: `remify(18px)`. */
    size?: CssLength;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
declare function DisclosureArrow({ open, openDirection, closedDirection, icon, size, className, slot, rootAttributes, }: DisclosureArrowProps): SafeHtml;

export { DisclosureArrow, type DisclosureArrowProps, type DisclosureDirection };
```

## `@kerfjs/ui/toolbar`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { S as Sides } from './sides-BPSWde0A.js';
import { PaneSeparatorSide } from './pane.js';
import './scroll-clearance-BikHljTc.js';
import './anchor-name-BZ1rpxaw.js';
import './css-values.js';
import './surface-tint-DQgYCaP9.js';

type ToolbarPosition = 'header' | 'footer';
/** Control-band density: `default` (60px with 44px groups) or `compact`. */
type ToolbarDensity = 'default' | 'compact';
interface ToolbarProps {
    /**
     * The toolbar's id, so app code can address it: name it as a scrolling
     * List's chrome in `wireScrollDividers({ targets })`, or find it in tests.
     */
    id?: string;
    leading?: KerfUiContent;
    center?: KerfUiContent;
    trailing?: KerfUiContent;
    label?: string;
    /** Use footer semantics for a bottom toolbar; defaults to header. */
    position?: ToolbarPosition;
    /**
     * `compact` sizes the toolbar to a 34px control band with 3px block
     * insets — 40px tall — for a header embedded in a panel or card. Fill it
     * with `ToolbarControlGroup size="compact"` groups; inline insets and the
     * gap between zones are unchanged. Composites that render a Toolbar from a
     * `ToolbarConfig` (Workbench, CollapsiblePanel, NavStack, SplitView) forward
     * it and size the groups they compose to match. Defaults to `default`.
     */
    density?: ToolbarDensity;
    /**
     * Physical divider edges in canonical top/right/bottom/left order, drawn
     * always. Defaults to none: a toolbar pinned over or under scrolling content
     * gets its divider from the scroll state instead — a `Pane` draws the line
     * between its chrome and content while content is scrolled away beneath it,
     * and `wireScrollDividers` `targets` can name a toolbar as chrome, which
     * then draws its facing side the same way.
     */
    dividerSides?: Sides;
    /** `balanced` gives both side zones equal tracks, centering the middle zone on the toolbar even if only one side has controls. */
    centerAlign?: 'center' | 'stretch' | 'balanced';
    /**
     * Component-owned responsive layout; applications choose the policy rather
     * than restyling toolbar internals. Under every policy the trailing zone
     * wraps its groups instead of clipping an action, and the center zone keeps
     * its whole content width: when the zones do not fit one row, the leading
     * title truncates with an ellipsis rather than the center overlapping it.
     * - `none` keeps one row; the leading identity truncates first.
     * - `stack` stacks the zones at `responsiveAt`, wrapping stacked control
     *   groups onto further rows.
     * - `wrap` keeps one row while every zone fits at its natural width, and
     *   otherwise moves the trailing zone below a whole leading identity.
     * - `wrap-groups` is for a leading zone of control groups rather than a
     *   title: each leading group shares a row with the trailing zone while it
     *   fits and otherwise moves, whole, to the next row; the trailing zone
     *   stays at the inline end. The leading zone draws no box of its own, so
     *   its padding and minimum-width tokens do not apply.
     * - `center-priority` gives an expanded center control the full row.
     * - `trailing-priority` moves an expanded trailing control to a full row
     *   below the leading identity at `responsiveAt`.
     */
    responsive?: 'none' | 'stack' | 'wrap' | 'wrap-groups' | 'center-priority' | 'trailing-priority';
    /** Container width at which `stack` or `trailing-priority` activates. */
    responsiveAt?: 'compact' | 'narrow';
    /**
     * Screen edges this toolbar claims for device safe-area compensation, for an
     * app bar or bottom bar that sits directly at a screen edge rather than in a
     * Pane header or footer. Each listed side pads by the inset its surrounding
     * layout reports through `--kui-edge-inset-*`, or the full device inset when
     * nothing routes that edge, while the toolbar's box and dividers paint
     * through. Omitted, the toolbar pads only the inline edges an owner such as
     * a Pane header hands it, and never a block edge.
     */
    safeAreaEdges?: readonly PaneSeparatorSide[];
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A toolbar's configuration, apart from its content: the props a composite
 * that renders a `Toolbar` for the app (a Workbench or CollapsiblePanel
 * toolbar) forwards, so the app configures that toolbar instead of styling it.
 */
type ToolbarConfig = Pick<ToolbarProps, 'density' | 'dividerSides' | 'centerAlign' | 'responsive' | 'responsiveAt' | 'safeAreaEdges'>;
declare function Toolbar({ id, leading, center, trailing, label, position, density, dividerSides, centerAlign, responsive, responsiveAt, safeAreaEdges, className, slot, rootAttributes, }: ToolbarProps): kerfjs.SafeHtml;

export { Sides, Toolbar, type ToolbarConfig, type ToolbarDensity, type ToolbarPosition, type ToolbarProps };
```

## `@kerfjs/ui/toolbar-text`

```ts
import * as kerfjs from 'kerfjs';
import { B as BoundText } from './bound-text-APboV7wZ.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength } from './css-values.js';

type ToolbarTextSize = 'xlarge' | 'xlarge-fixed' | 'large' | 'default' | 'small' | 'xsmall';
type ToolbarTextTone = 'default' | 'dark';
/** ARIA heading level for a title exposed as a heading landmark. */
type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
interface ToolbarTextBaseProps {
    /**
     * The title. A signal renders as a value hole, so the text updates in place
     * without re-running the host render; truncation still applies.
     */
    text: BoundText;
    size?: ToolbarTextSize;
    /**
     * Use loud-toolbar foregrounds on a toolbar painted with the inverse loud
     * fill, matching dark control groups; like them it inverts with the color
     * scheme. Over a dark photo or scrim keep the default tone inside a
     * `BackdropImage` overlay, which takes the dark scheme under its scrim.
     */
    tone?: ToolbarTextTone;
    /** Hide below this Toolbar content width; requires wireToolbarVisibility. */
    hideBelow?: CssLength;
    /** Show only below this Toolbar content width; requires wireToolbarVisibility. */
    showBelow?: CssLength;
    className?: string;
    /** Optional id, e.g. so a dialog can reference the title via aria-labelledby. */
    id?: string;
    /**
     * Show a trailing ellipsis (…) where the text is truncated — on the single line
     * (default), or at the `maxLines` boundary when wrapping. Set false to hard-clip
     * instead. Default true.
     */
    ellipsis?: boolean;
    /**
     * Grow to fill the free space of the flex row it sits in (a Toolbar zone),
     * truncating at the space left by its siblings instead of taking only its
     * text's width. Default false.
     */
    fill?: boolean;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /**
     * Cap wrapped text to this many lines, truncating past it. Only takes effect with
     * `wrap`; ignored on a single line. `null`/omitted wraps without a line cap. Default null.
     */
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
type ToolbarTextWrappingProps = {
    /** Wrap onto multiple lines; combine with `maxLines` to cap them. */
    wrap: true;
    maxLines?: number | null;
} | {
    wrap?: false;
    maxLines?: never;
};
type ToolbarTextProps = ToolbarTextBaseProps & (({
    action?: never;
    /** Expose `role="heading"` and `aria-level` on read-only text. */
    headingLevel?: HeadingLevel;
    /** Render an unanimated loading skeleton instead of the text. */
    placeholder?: boolean;
    /**
     * Quiet, single-line supporting copy under the title ("Changes save
     * automatically."), truncating with an ellipsis. Title and description
     * share the toolbar's control band and the same text start, with or
     * without a leading icon group. With a description, `id` and
     * `headingLevel` apply to the title alone, so a dialog's
     * `aria-labelledby` names only the title. A signal ("Working · 8s")
     * updates in place without re-running the host render.
     */
    description?: BoundText;
    /** Id for the description, for a dialog's `aria-describedby`. */
    descriptionId?: string;
} & ToolbarTextWrappingProps) | {
    /** Render a native button with this delegated action; the app owns editing. */
    action: string;
    headingLevel?: never;
    placeholder?: never;
    wrap?: never;
    maxLines?: never;
    description?: never;
    descriptionId?: never;
});
declare function ToolbarText({ text, size, tone, hideBelow, showBelow, className, id, headingLevel, placeholder, wrap, ellipsis, maxLines, fill, slot, action, description, descriptionId, rootAttributes, }: ToolbarTextProps): kerfjs.SafeHtml;

export { BoundText, type HeadingLevel, ToolbarText, type ToolbarTextProps, type ToolbarTextSize, type ToolbarTextTone };
```

## `@kerfjs/ui/toolbar-control-group`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength } from './css-values.js';
import { S as SemanticTone } from './semantic-tone-CdW013KF.js';
import { ButtonLabel } from './button.js';
import './badge.js';
import './bound-text-APboV7wZ.js';

type ToolbarControlGroupAppearance = 'contained' | 'borderless';
type ToolbarControlGroupTone = 'default' | 'dark';
/** Surface material: the opaque `solid` fill (default) or translucent `glass`. */
type ToolbarControlGroupMaterial = 'solid' | 'glass';
/** Quiet palette for a contained, single decorative icon tile. */
type ToolbarControlGroupTileTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';
type ToolbarControlGroupButtonAppearance = 'plain' | 'push';
type ToolbarControlGroupShape = 'pill' | 'rounded';
type ToolbarControlGroupSize = 'default' | 'compact';
type ToolbarControlGroupDensity = 'default' | 'compact' | /** @deprecated Use default. */ 'comfortable' | /** @deprecated Use compact. */ 'tight';
type ToolbarControlGroupContent = 'icon' | 'text' | 'mixed' | 'avatar' | 'search';
type ToolbarControlGroupFocusRing = 'control' | 'outline' | 'halo';
type ToolbarControlGroupSelectedChrome = 'raised' | 'filled' | 'outline' | 'none';
type ToolbarControlGroupSelectedTone = 'brand' | 'neutral' | 'pop';
type ToolbarControlGroupOverflow = 'visible' | 'scroll' | 'wrap';
type ToolbarControlGroupExpandedOverflow = 'clip' | 'visible';
type ToolbarControlGroupMenuInset = 'none' | 'compact' | 'default' | /** @deprecated Use default. */ 'standard' | /** @deprecated Use none. */ 'list-zero';
type ToolbarControlGroupVisibility = 'always' | 'compact-only' | 'hide-collapsed-tiny' | 'yield-to-expanded-sibling' | 'yield-to-priority-row';
type ToolbarControlGroupSizing = 'content' | 'grow' | 'fill';
type ToolbarControlGroupPlacement = 'start' | 'center' | 'end';
interface ToolbarActionLinkProps {
    href: string;
    label: string;
    icon?: KerfUiContent;
    /** Optional machine-readable detail hidden visually but included in the default accessible name. */
    detail?: string;
    /** Override the accessible name when surrounding context is needed. */
    ariaLabel?: string;
    /** Open in a new tab with a safe rel and announce that behavior. */
    external?: boolean;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/** A semantic anchor with ToolbarControlGroup-owned action geometry. */
declare function ToolbarActionLink({ href, label, icon, detail, ariaLabel, external, className, slot, rootAttributes, }: ToolbarActionLinkProps): kerfjs.SafeHtml;
/**
 * A ToolbarButton's content: a labeled button (its text names it), or an
 * icon-only control named by `ariaLabel`. In an avatar group
 * (`content="avatar"`) the button shows the group's `avatarImage`, so it
 * takes only `ariaLabel` (KF-CFWFAE).
 */
type ToolbarButtonContent = {
    /** The visible label, after the icon. */
    children: ButtonLabel;
    /** A leading icon, such as a `LucideIcon`; it is decorative. */
    icon?: KerfUiContent;
    /** Override the accessible name when the label is not enough. */
    ariaLabel?: string;
} | {
    children?: undefined;
    /**
     * The icon of an icon-only control; omitted in an avatar group, whose
     * avatar image the button shows.
     */
    icon?: KerfUiContent;
    /** The accessible name of an icon-only or avatar control. */
    ariaLabel: string;
};
type ToolbarButtonProps = ToolbarButtonContent & {
    /** The `data-action` name a delegated handler dispatches on. */
    action?: string;
    /** A toggle's state, reported as `aria-pressed`; unset for a plain action. */
    pressed?: boolean;
    /**
     * The id of a native `popover` element this button opens or closes (the
     * Popover API's invoker; KF-PAMQNM).
     */
    popoverTarget?: string;
    /** What the button does to its `popoverTarget`; the browser default is `toggle`. */
    popoverTargetAction?: 'toggle' | 'show' | 'hide';
    /** The kind of popup the button opens, reported as `aria-haspopup`. */
    ariaHasPopup?: 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog';
    disabled?: boolean;
    /** Native hover text that says more than the accessible name. */
    title?: string;
    /** `none` keeps this pressed control looking like its neighbors. */
    selectedChrome?: 'none';
    /**
     * A count, short text, or `true` for a text-free dot over the button's
     * top-trailing corner, such as how many workers are live. A count of 0 (or
     * less) and empty text show no badge. The badge is decorative
     * (`aria-hidden`): put its meaning in `ariaLabel` (or the visible label)
     * and `title` yourself, for example "Workers, 2 live".
     */
    badge?: number | string | true;
    /** The badge's tone (default `danger`). */
    badgeTone?: SemanticTone;
    /**
     * The largest count shown in full; a larger count shows as `{badgeMax}+`
     * (default 99, so 100 shows "99+"). Text badges are shown as given.
     */
    badgeMax?: number;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
};
/**
 * A native button in a ToolbarControlGroup: the group owns its geometry,
 * focus ring, pressed chrome, and busy state, exactly as for a hand-written
 * `<button type="button">`.
 */
declare function ToolbarButton({ children, icon, ariaLabel, action, pressed, popoverTarget, popoverTargetAction, ariaHasPopup, disabled, title, selectedChrome, badge, badgeTone, badgeMax, className, slot, rootAttributes, }: ToolbarButtonProps): kerfjs.SafeHtml;
interface ToolbarControlGroupProps {
    children: KerfUiContent;
    label?: string;
    className?: string;
    expanded?: boolean;
    single?: boolean;
    appearance?: ToolbarControlGroupAppearance;
    tone?: ToolbarControlGroupTone;
    /**
     * `glass` paints the group on the translucent chrome material (backdrop
     * blur and saturation) with a specular edge and a soft shadow, for a group
     * floating over imagery or a clear toolbar. Controls take the normal text
     * color so they keep AA over any content; the fill turns opaque under
     * reduced transparency, increased contrast, static effects, or without
     * backdrop-filter support. A borderless group has no surface and ignores it.
     */
    material?: ToolbarControlGroupMaterial;
    /** Quiet fill, matching border and foreground for a contained single group whose only child is a decorative SVG. Ignored for interactive or mixed content. */
    tileTone?: ToolbarControlGroupTileTone;
    buttonAppearance?: ToolbarControlGroupButtonAppearance;
    /** Corner shape: fully round `pill` (default) or a softer `rounded` rectangle. */
    shape?: ToolbarControlGroupShape;
    size?: ToolbarControlGroupSize;
    density?: ToolbarControlGroupDensity;
    content?: ToolbarControlGroupContent;
    /** Whether controls paint focus individually or the group paints an outline/halo on focus-within. */
    focusRing?: ToolbarControlGroupFocusRing;
    /**
     * Chrome a pressed (`aria-pressed="true"`) control paints. `none` keeps a
     * pressed control looking like its neighbors, for an icon-state toggle whose
     * glyph already shows the state (an empty or filled star); hover and the
     * focus ring are unchanged. One control can opt out alone with
     * `data-selected-chrome="none"` on its own button.
     */
    selectedChrome?: ToolbarControlGroupSelectedChrome;
    selectedTone?: ToolbarControlGroupSelectedTone;
    /** Size a nested Web Awesome dropdown trigger as part of this group. */
    nestedDropdown?: boolean;
    /** Configure the nested dropdown menu inset without consumer ::part() CSS. */
    menuInset?: ToolbarControlGroupMenuInset;
    /** Keep an overlong row inside the available width by scrolling or wrapping. */
    overflow?: ToolbarControlGroupOverflow;
    /** Let app-owned anchored surfaces extend outside an expanded search group. Collapsed searches retain their clipping. */
    expandedOverflow?: ToolbarControlGroupExpandedOverflow;
    /**
     * Responsive visibility owned by the enclosing Toolbar container.
     * `yield-to-expanded-sibling` hides this group in a 480px-or-narrower
     * Toolbar while another group in any of its zones is expanded, including
     * a group relocated there from a collapsed panel.
     * `yield-to-priority-row` hides this trailing group exactly while its
     * Toolbar's `responsive="trailing-priority"` row is active (an expanded
     * trailing sibling at the Toolbar's `responsiveAt` width), so the app never
     * restates that breakpoint with `hideBelow`.
     */
    visibility?: ToolbarControlGroupVisibility;
    /** Hide below this Toolbar content width; requires wireToolbarVisibility. */
    hideBelow?: CssLength;
    /** Show only below this Toolbar content width; requires wireToolbarVisibility. */
    showBelow?: CssLength;
    /** Intrinsic (default), grow from a basis, or occupy a full wrapping row. */
    sizing?: ToolbarControlGroupSizing;
    /** `center` centers controls on each line. `end` places the group at the end of its flex row in a wrapping Toolbar zone. */
    placement?: ToolbarControlGroupPlacement;
    /** CSS length used as the minimum width and flex basis for `sizing="grow"`; defaults to 19rem. */
    growBasis?: string;
    /**
     * Move this group into the work-area toolbar when its panel collapses.
     * A labeled relocatable group is keyed by its `label` (a `data-key`
     * `rootAttributes` overrides it), so it keeps its DOM node, and a focused
     * control keeps focus, when the relocated set changes around it. Give
     * relocatable groups in one panel distinct labels.
     */
    relocateOnCollapse?: boolean;
    /** Add contrast behind photo-backed avatar content. */
    scrim?: boolean;
    /** Block the group's controls and show a spinner without changing its dimensions. */
    busy?: boolean;
    /** Announced status while busy; defaults to “Working”. */
    busyLabel?: string;
    /**
     * Avatar image URL. A single-control group paints it on the group; a
     * multi-control group paints it only on the pressed selection highlight.
     */
    avatarImage?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
declare function ToolbarControlGroup({ children, label, className, expanded, single, appearance, tone, material, tileTone, buttonAppearance, shape, size, density, content, focusRing, selectedChrome, selectedTone, nestedDropdown, menuInset, overflow, expandedOverflow, visibility, hideBelow, showBelow, sizing, placement, growBasis, relocateOnCollapse, scrim, busy, busyLabel, avatarImage, slot, rootAttributes, }: ToolbarControlGroupProps): kerfjs.SafeHtml;

export { ToolbarActionLink, type ToolbarActionLinkProps, ToolbarButton, type ToolbarButtonContent, type ToolbarButtonProps, ToolbarControlGroup, type ToolbarControlGroupAppearance, type ToolbarControlGroupButtonAppearance, type ToolbarControlGroupContent, type ToolbarControlGroupDensity, type ToolbarControlGroupExpandedOverflow, type ToolbarControlGroupFocusRing, type ToolbarControlGroupMaterial, type ToolbarControlGroupMenuInset, type ToolbarControlGroupOverflow, type ToolbarControlGroupPlacement, type ToolbarControlGroupProps, type ToolbarControlGroupSelectedChrome, type ToolbarControlGroupSelectedTone, type ToolbarControlGroupShape, type ToolbarControlGroupSize, type ToolbarControlGroupSizing, type ToolbarControlGroupTileTone, type ToolbarControlGroupTone, type ToolbarControlGroupVisibility };
```

## `@kerfjs/ui/floating-toolbar`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength } from './css-values.js';

/** Where a {@link FloatingToolbar} floats within its positioned container. */
type FloatingToolbarPosition = 'bottom' | 'bottom-start' | 'bottom-end' | 'top' | 'top-start' | 'top-end';
interface FloatingToolbarProps {
    /** Toolbar contents — normally one or more `ToolbarControlGroup`s. */
    children: KerfUiContent;
    /** Accessible name for the toolbar (required — it exposes `role="toolbar"`). */
    label: string;
    /**
     * Corner or edge it floats to inside its nearest positioned ancestor.
     * Default: `'bottom-end'`.
     */
    position?: FloatingToolbarPosition;
    /** Keep the toolbar in normal document flow instead of floating over content. */
    placement?: 'floating' | 'inline';
    /**
     * Distance from the container edges named by `position`. Default:
     * `space('m')` (16px, 8px past a top toolbar's own inset). Omit it inside a
     * `Workbench`, `CollapsiblePanel`, or `ResizableRegion` restore corner: the
     * corner owns the inset there and sets it to zero.
     */
    inset?: CssLength;
    /** Add device or layout-routed safe-area insets to the positioned edges. */
    safeAreaInsets?: boolean;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A toolbar that floats above the main content of its nearest positioned
 * ancestor — a transparent, forced-dark cluster of controls (e.g. a drawer
 * restore button) that sits over the content but NOT over dialogs or overlays
 * (it is not in the top layer). It is inset from the container edges by
 * `inset` (default `--kui-space-m`, i.e. 8px more than a top toolbar's own
 * inset); pass a typed length to move it. Inside a `Workbench`, `CollapsiblePanel`, or
 * `ResizableRegion` restore corner the corner owns the inset, so the toolbar
 * floats from the corner's own position. While one of those layouts has a
 * side overlay open over the toolbar's region (a Workbench rail overlay, a
 * `wireSidebar` compact overlay, an overlay `CollapsiblePanel` or horizontal
 * `ResizableRegion`), the toolbar is hidden — unfocusable and out of the
 * accessibility tree — until the overlay closes. The app owns the controls
 * and their behavior — wire them with `delegate()` as usual. Set
 * `placement="inline"` for normal flow when an owner already positions the
 * control; floating placement can add safe-area insets to its per-edge tokens.
 */
declare function FloatingToolbar({ children, label, position, placement, inset, safeAreaInsets, className, slot, rootAttributes, }: FloatingToolbarProps): kerfjs.SafeHtml;

export { FloatingToolbar, type FloatingToolbarPosition, type FloatingToolbarProps };
```

## `@kerfjs/ui/popup-menu`

```ts
export { P as PopupMenu, a as PopupMenuAnchor, b as PopupMenuDivider, c as PopupMenuElement, n as PopupMenuEmphasis, d as PopupMenuEntry, e as PopupMenuHeading, f as PopupMenuItem, g as PopupMenuPlacement, h as PopupMenuProps, i as PopupMenuRadioItem, p as PopupMenuSize, j as closePopupMenu, k as closedPopupMenuRoot, l as isPopupMenuOpen, o as openPopupMenu, m as openPopupMenuAt } from './popup-menu-KXD9MQr3.js';
import 'kerfjs';
import './semantic-content-BbzjvSu9.js';

/** Where and how a context menu was requested. */
type ContextMenuOrigin = {
    /** Viewport x: the pointer, or the focused element's inline-start edge. */
    x: number;
    /** Viewport y: the pointer, or the focused element's bottom edge. */
    y: number;
    /** The element focus returns to when the menu closes. */
    opener: HTMLElement;
    /** `pointer` for a right-click or ctrl-click, `keyboard` for Shift+F10 or the context-menu key. */
    source: 'pointer' | 'keyboard';
};
/** Opens the menu for `target`, the element matching the wired selector. */
type ContextMenuOpener = (target: HTMLElement, origin: ContextMenuOrigin) => void;
/**
 * Call `open` once per context-menu gesture on an element matching `selector`
 * inside `root` (KF-0EKJS5): from a pointer `contextmenu` with the pointer
 * point, or from Shift+F10 or the context-menu key with the focused element as
 * the anchor and focus-return opener. WebKit on macOS sends no `contextmenu`
 * for those keys, so the helper handles them itself, and it suppresses the
 * keyboard `contextmenu` that Chromium and Firefox send after them, so the
 * menu never opens twice. Pass the origin to `openPopupMenuAt`. Returns a
 * disposer.
 */
declare function wireContextMenuTrigger(root: Element, selector: string, open: ContextMenuOpener): () => void;

export { type ContextMenuOpener, type ContextMenuOrigin, wireContextMenuTrigger };
```

## `@kerfjs/ui/list-header`

```ts
import { SafeHtml } from 'kerfjs';
import { HeadingLevel } from './toolbar-text.js';
import './bound-text-APboV7wZ.js';
import './extension-attributes-CnqvBmj3.js';
import './css-values.js';

type ListHeaderRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-action'?: never;
    'data-has-badge'?: never;
    'data-has-count'?: never;
    'data-density'?: never;
    'data-size'?: never;
    'data-divider'?: never;
    'data-inline'?: never;
    'data-width'?: never;
    'data-wrap'?: never;
    'data-v-align'?: never;
    'data-indicator-tone'?: never;
    'data-toggle'?: never;
    'data-leading-edge'?: never;
}>;
type ListHeaderTriggerAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-action'?: never;
    'data-kui-disabled'?: never;
    popoverTarget?: string;
    popoverTargetAction?: 'toggle' | 'show' | 'hide';
    'aria-controls'?: string;
    'aria-haspopup'?: 'dialog' | 'menu' | 'listbox' | 'tree' | 'grid' | 'true';
}>;
interface ListHeaderBaseProps {
    label: string;
    /** Visual label size, independent of the native heading level. Default `sm`. */
    size?: 'xs' | 'sm' | 'm' | 'l' | 'xl';
    density?: 'default' | 'compact' | /** @deprecated Use default. */ 'standard';
    divider?: 'none' | 'before' | 'after' | 'both';
    /** Shrink-wrap the header without its default outer margin, border, or padding. */
    inline?: boolean;
    /** Fill the available row or shrink-wrap while retaining normal header geometry. */
    width?: 'fill' | 'content';
    /**
     * Wrap a long label onto further lines instead of truncating it to one
     * ellipsized line. Default false. Use it where the whole label must stay
     * readable in a narrow column, such as a specimen or form-section heading.
     */
    wrap?: boolean;
    /**
     * Where a heading's label sits in its 44px (compact 36px) title row (KF-6GT9QT).
     * `bottom` (the default) seats the label on the row's block end, so the gap
     * from its text to the content below is just the list's gap, with or
     * without a trailing `action`. `middle` centers it in the row, the
     * pre-KF-6GT9QT geometry, for a header that reads better centered (beside a
     * tall control, or as a standalone row). Applies to heading headers; a
     * `toggle` header's label is a control and stays centered.
     */
    vAlign?: 'bottom' | 'middle';
    /**
     * Start the label on another component's leading-content edge (KF-J8GMA2).
     * `summary-row` spans the full width as `SummaryRow`s do and starts the
     * label where their leading content starts, compacting with them at the
     * same width; for a fill-width header directly above summary rows.
     */
    leadingEdge?: 'default' | 'summary-row';
    indicatorTone?: 'neutral' | 'accent' | 'pop' | 'danger';
    /** Render as an unanimated loading skeleton: keep the label and action affordance, disable interaction. */
    placeholder?: boolean;
    rootAttributes?: ListHeaderRootAttributes;
    triggerAttributes?: ListHeaderTriggerAttributes;
    /**
     * The id of the region the header's toggle or action shows or hides,
     * reported as `aria-controls` on its trigger.
     */
    controls?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A toggle header's one trailing overflow button (KF-X2MRCT): its own focus
 * stop at the logical end, outside the disclosure button, opening the
 * section's commands. The label and arrow toggle the section; the overflow
 * button never does.
 */
type ListHeaderOverflowProps = {
    /** The overflow button's `data-action`. */
    overflowAction: string;
    /** Its accessible name and tooltip ("Group actions"). */
    overflowLabel: string;
    /** Its icon, typically an `Ellipsis` `LucideIcon`. */
    overflowIcon: SafeHtml;
    overflowDisabled?: boolean;
    /**
     * Popup metadata for the overflow button (`popoverTarget`,
     * `aria-haspopup`, `aria-controls`, `data-*`).
     */
    overflowTriggerAttributes?: ListHeaderTriggerAttributes;
} | {
    overflowAction?: never;
    overflowLabel?: never;
    overflowIcon?: never;
    overflowDisabled?: never;
    overflowTriggerAttributes?: never;
};
/** The non-toggle modes take no overflow button. */
type ListHeaderNoOverflow = {
    overflowAction?: never;
    overflowLabel?: never;
    overflowIcon?: never;
    overflowDisabled?: never;
    overflowTriggerAttributes?: never;
};
type ListHeaderTrailingAction = {
    action: string;
    actionLabel: string;
    actionIcon: SafeHtml;
    actionDisabled?: boolean;
    disabledReason?: string;
    triggerAttributes?: ListHeaderTriggerAttributes;
} | {
    action?: never;
    actionLabel?: never;
    actionIcon?: never;
    actionDisabled?: never;
    disabledReason?: never;
    triggerAttributes?: never;
};
type ListHeaderModeProps = ({
    /** Render the title as a controlled disclosure trigger. */
    toggle: true;
    /** A toggle's label is its button text, not a heading. */
    headingLevel?: never;
    action: string;
    expanded: boolean;
    actionIcon?: SafeHtml;
    actionLabel?: never;
    actionDisabled?: boolean;
    disabledReason?: string;
    titleAction?: never;
    titleActionLabel?: never;
    titleActionDisabled?: never;
    titleDisabledReason?: never;
    titleTriggerAttributes?: never;
} & ListHeaderOverflowProps) | ({
    /** Render the title as a named action inside a native heading. */
    titleAction: string;
    titleActionLabel: string;
    titleActionDisabled?: boolean;
    titleDisabledReason?: string;
    titleTriggerAttributes?: ListHeaderTriggerAttributes;
    toggle?: false;
    headingLevel?: HeadingLevel;
    expanded?: never;
} & ListHeaderTrailingAction & ListHeaderNoOverflow) | ({
    /** Render a separately named trailing action. */
    toggle?: false;
    /**
     * Native heading level (`h1`–`h6`) of the label. Default `2`. Match the
     * document outline; the visual treatment does not change.
     */
    headingLevel?: HeadingLevel;
    action: string;
    actionLabel: string;
    actionIcon: SafeHtml;
    expanded?: never;
    actionDisabled?: boolean;
    disabledReason?: string;
    titleAction?: never;
    titleActionLabel?: never;
    titleActionDisabled?: never;
    titleDisabledReason?: never;
    titleTriggerAttributes?: never;
} & ListHeaderNoOverflow) | ({
    /** Render a passive section heading. */
    toggle?: false;
    /**
     * Native heading level (`h1`–`h6`) of the label. Default `2`. Match the
     * document outline; the visual treatment does not change.
     */
    headingLevel?: HeadingLevel;
    action?: never;
    actionLabel?: never;
    actionIcon?: never;
    expanded?: never;
    actionDisabled?: never;
    disabledReason?: never;
    titleAction?: never;
    titleActionLabel?: never;
    titleActionDisabled?: never;
    titleDisabledReason?: never;
    titleTriggerAttributes?: never;
} & ListHeaderNoOverflow);
type ListHeaderIndicatorProps = {
    count: number;
    countLabel: string;
    badge?: never;
    status?: never;
} | {
    count?: never;
    countLabel?: never;
    /** Non-count indicator text or content; ListHeader wraps it in its own compact Badge. */
    badge?: string | SafeHtml | undefined;
    /** Status text or content, wrapped in its own compact Badge after `badge`. */
    status?: string | SafeHtml | undefined;
};
type ListHeaderProps = ListHeaderBaseProps & ListHeaderIndicatorProps & ListHeaderModeProps;
declare function ListHeader({ label, size, headingLevel, count, countLabel, badge, status, density, divider, inline, width, wrap, vAlign, leadingEdge, indicatorTone, action, actionLabel, actionIcon, actionDisabled, disabledReason, titleAction, titleActionLabel, titleActionDisabled, titleDisabledReason, titleTriggerAttributes, expanded, toggle, overflowAction, overflowLabel, overflowIcon, overflowDisabled, overflowTriggerAttributes, placeholder, rootAttributes, triggerAttributes, controls, slot, }: ListHeaderProps): SafeHtml;

export { ListHeader, type ListHeaderProps };
```

## `@kerfjs/ui/list`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { S as StructuralRootAttributes } from './extension-attributes-CnqvBmj3.js';
import { H as HorizontalAlignment, L as ListVerticalAlignment } from './flex-alignment-4ms8ZbV8.js';
export { V as VerticalAlignment } from './flex-alignment-4ms8ZbV8.js';
import { S as ScrollClearance } from './scroll-clearance-BikHljTc.js';
import { S as Sides } from './sides-BPSWde0A.js';
import { UiGap, CssFlexKeyword, CssFlex, CssLength } from './css-values.js';
export { UiGapValue, UiSpaceName } from './css-values.js';

type ListRootAttributes = StructuralRootAttributes & Readonly<{
    'data-component'?: never;
    'data-gap'?: never;
    'data-flex'?: never;
    'data-fill'?: never;
    'data-h-align'?: never;
    'data-v-align'?: never;
    'data-scrollable'?: never;
    'data-scroll-clearance'?: never;
    'data-frame'?: never;
    'data-presentation'?: never;
    'data-separators'?: never;
    'data-surface'?: never;
    'data-inset'?: never;
    'data-content-width'?: never;
    'data-content-align'?: never;
    'data-text-insets'?: never;
    'data-control-insets'?: never;
}>;
/**
 * A solid surface painted behind a List: `base` is the page surface
 * (`--kui-color-surface`), `raised` the raised surface
 * (`--kui-color-surface-raised`). A lowered region is a `SunkenPanel`.
 */
type ListSurface = 'base' | 'raised';
/**
 * A preset inset on all four sides. `document` is the reading inset for long
 * content such as a reader view: 24px block and 32px inline, narrowing to
 * 16px inline below 576px. It replaces any `textInsets`/`controlInsets`.
 */
type ListInset = 'document';
/**
 * A readable measure for a page's content column: `compact` 440px, `medium`
 * 640px, or `wide` 864px of content, the same steps as a catalog example's
 * `contentWidth`.
 */
type ListContentWidth = 'compact' | 'medium' | 'wide';
/**
 * How a List's rows are selected: `single` makes it a labeled
 * `role="listbox"` of options (`SummaryRow`, `ContentItem
 * selectionMode="single"`); `multiple` makes it a labeled multi-select grid
 * of `ContentItem selectionMode="multiple"` rows.
 */
type ListSelectionMode = 'single' | 'multiple';
/**
 * A landmark a List names itself as: `region` renders `role="region"`, for a
 * stack people navigate to by name (a reader, a result picker, a board
 * column); `group` renders `role="group"`, for content that belongs together
 * under one name (a read-only field preview named by its `FieldLabel`). Either
 * takes a name: `ariaLabel`, or `labelledBy`, the id of a visible label.
 */
type ListLandmark = 'region' | 'group';
interface ListBaseProps {
    children?: KerfUiContent;
    /** Standard gap (`true`), one spacing value, or separate column and row values. Defaults to no gap. */
    gap?: boolean | UiGap;
    /** Allow this list to grow/shrink, use a keyword, or supply a typed CSS flex shorthand. */
    flex?: boolean | CssFlexKeyword | CssFlex;
    /**
     * Fill the height of a parent with a definite height, such as an app root or
     * a fixed-height frame, when this list is that parent's layout root. Inside a
     * flex layout use `flex` instead. Defaults to false.
     */
    fill?: boolean;
    /** Horizontal alignment. Defaults to full to preserve stretch-aligned list children. */
    hAlign?: HorizontalAlignment;
    /** Vertical distribution. Defaults to top. */
    vAlign?: ListVerticalAlignment;
    /**
     * Own vertical scrolling and overscroll containment. Children keep their
     * natural height and scroll instead of shrinking. To bound the list by a
     * `max-height` ancestor (no definite height), give that ancestor a flex
     * column and use `flex`; `fill` needs a definite-height parent.
     */
    scrollable?: boolean;
    /**
     * Clear chrome that lies over this scrollable List's block-start and/or
     * block-end edge, such as a `DialogSurface` floating footer. The List adds
     * the inherited `--kui-scroll-clearance-block-*` context that chrome
     * publishes to its own block padding and `scroll-padding`, so its rows
     * scroll visibly beneath the chrome while the first and last rows (and any
     * row focused or scrolled into view) can still rest clear of it. Opt in only
     * the one scroller that reaches the covered edge. Defaults to none.
     */
    scrollClearance?: ScrollClearance;
    /**
     * Draw a bordered, rounded frame around the stack: a 1px neutral border,
     * the standard control radius, and a 4px inset on every side that keeps the
     * first and last rows' focus rings inside a scrolling frame's clip. It
     * replaces any `inset`/`textInsets`/`controlInsets`. With `scrollable` and
     * `maxHeight` it is a bounded result picker of `ListItem` rows.
     */
    frame?: boolean;
    /**
     * `grouped` draws the stack as one rounded card of edge-to-edge rows (the
     * settings-list pattern, KF-CQYM8J): an 8px inline margin, a 1px neutral
     * border, the rounded radius, and a lowered fill (`surface="base"` for the
     * page surface). Rows touch; hover, selected, and pressed fill the whole
     * row band and the card clips the first and last rows to its corners.
     * The list draws the separators between rows (`separators`); a row's own
     * `divider` does not apply. It replaces `gap`, `inset`, `textInsets`, and
     * `controlInsets`, and cannot be combined with `frame`. Default `plain`.
     */
    presentation?: ListPresentation;
    /**
     * The separators a `grouped` list draws above each row after the first.
     * `auto` (default) insets a row's separator to its label when the row has
     * a leading icon or icon tile and runs it edge to edge otherwise; `inset`
     * and `full` force one style; `none` draws none. Ignored when `plain`.
     */
    separators?: ListSeparators;
    /**
     * The List's maximum block size, a typed `CssLength` from
     * `@kerfjs/ui/css-values` (such as `rem(14)`). Pair it with `scrollable` so
     * rows beyond it scroll; it bounds the List without a flex-column ancestor.
     */
    maxHeight?: CssLength;
    /**
     * The List's minimum block size, a typed `CssLength` (such as `rem(4.25)`),
     * so a short or empty result set keeps a stable box. Defaults to no minimum.
     */
    minHeight?: CssLength;
    /**
     * Paint a solid surface behind the stack, including its insets: for a strip
     * of chrome (a banner above a sunken work area) that must not show the
     * lowered tint around its content. Omitted, the List is transparent.
     */
    surface?: ListSurface;
    /** Physical divider edges in canonical top/right/bottom/left order. */
    dividerSides?: Sides;
    /** A preset four-sided inset; see `ListInset`. */
    /**
     * Cap the list's content at a readable measure, plus its insets, so a page
     * column needs no application CSS. Composes with `inset="document"`.
     */
    contentWidth?: ListContentWidth;
    /** Where a `contentWidth` column sits: `center` (default) or `start`. */
    contentAlign?: 'start' | 'center';
    inset?: ListInset;
    /** Physical sides that receive the standard 17px text inset. */
    textInsets?: Sides;
    /** Physical sides that receive the standard 8px control inset. Text insets win on overlap. */
    controlInsets?: Sides;
    className?: string;
    /**
     * The list's id, so app code can address it: name it as a
     * `wireScrollDividers` scroller (with a `Toolbar` above it as its chrome),
     * or find it in tests.
     */
    id?: string;
    /**
     * Hide the list (`hidden`), as the region a `ListHeader` toggle with
     * `controls` collapses.
     */
    hidden?: boolean;
    /**
     * Safe `data-*`, `aria-*`, and structural `role` metadata (`aria-busy`, a
     * drop target's role); List-owned structural attributes remain protected,
     * and a selectable or landmark List owns its role and name. Name a region
     * or group with `landmark` and `ariaLabel` or `labelledBy`, which a view
     * document can carry.
     */
    rootAttributes?: ListRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
type ListProps = ListBaseProps & ({
    /**
     * Make this list a labeled single-select `role="listbox"` of options
     * (`single`) or a labeled multi-select grid of `ContentItem
     * selectionMode="multiple"` rows (`multiple`). Omitted, the List is
     * layout only.
     */
    selectionMode?: never;
    /**
     * Name this list as a landmark: `region` or `group` renders that role,
     * named by `ariaLabel` or `labelledBy`. Not combined with
     * `selectionMode`.
     */
    landmark?: never;
    /**
     * Accessible name for the listbox, grid, or landmark; required with
     * `selectionMode`, or with `landmark` unless `labelledBy` names it.
     */
    ariaLabel?: string;
    /**
     * The id of the visible element that names a landmark List (a
     * `FieldLabel id`), rendered as `aria-labelledby`, in place of
     * `ariaLabel`.
     */
    labelledBy?: never;
} | {
    /**
     * Make this list a labeled single-select `role="listbox"` of options
     * (`single`) or a labeled multi-select grid of `ContentItem
     * selectionMode="multiple"` rows (`multiple`). Omitted, the List is
     * layout only.
     */
    selectionMode: ListSelectionMode;
    /**
     * Name this list as a landmark: `region` or `group` renders that role,
     * named by `ariaLabel` or `labelledBy`. Not combined with
     * `selectionMode`.
     */
    landmark?: never;
    /**
     * Accessible name for the listbox, grid, or landmark; required with
     * `selectionMode`, or with `landmark` unless `labelledBy` names it.
     */
    ariaLabel: string;
    /**
     * The id of the visible element that names a landmark List (a
     * `FieldLabel id`), rendered as `aria-labelledby`, in place of
     * `ariaLabel`.
     */
    labelledBy?: never;
} | {
    /**
     * Make this list a labeled single-select `role="listbox"` of options
     * (`single`) or a labeled multi-select grid of `ContentItem
     * selectionMode="multiple"` rows (`multiple`). Omitted, the List is
     * layout only.
     */
    selectionMode?: never;
    /**
     * Name this list as a landmark: `region` or `group` renders that role,
     * named by `ariaLabel` or `labelledBy`. Not combined with
     * `selectionMode`.
     */
    landmark: ListLandmark;
    /**
     * Accessible name for the listbox, grid, or landmark; required with
     * `selectionMode`, or with `landmark` unless `labelledBy` names it.
     */
    ariaLabel: string;
    /**
     * The id of the visible element that names a landmark List (a
     * `FieldLabel id`), rendered as `aria-labelledby`, in place of
     * `ariaLabel`.
     */
    labelledBy?: never;
} | {
    /**
     * Make this list a labeled single-select `role="listbox"` of options
     * (`single`) or a labeled multi-select grid of `ContentItem
     * selectionMode="multiple"` rows (`multiple`). Omitted, the List is
     * layout only.
     */
    selectionMode?: never;
    /**
     * Name this list as a landmark: `region` or `group` renders that role,
     * named by `ariaLabel` or `labelledBy`. Not combined with
     * `selectionMode`.
     */
    landmark: ListLandmark;
    /**
     * Accessible name for the listbox, grid, or landmark; required with
     * `selectionMode`, or with `landmark` unless `labelledBy` names it.
     */
    ariaLabel?: never;
    /**
     * The id of the visible element that names a landmark List (a
     * `FieldLabel id`), rendered as `aria-labelledby`, in place of
     * `ariaLabel`.
     */
    labelledBy: string;
});
/**
 * A list's configuration, apart from its content and styling hooks: the props a
 * composite that renders a `List` for the app (the Workbench's `mainHeader` /
 * `mainFooter` chrome) forwards, so the app configures that list instead of
 * styling it. An omitted or `undefined` field keeps the composite's default.
 */
type ListConfig = Pick<ListProps, 'gap' | 'hAlign' | 'vAlign' | 'dividerSides' | 'textInsets' | 'controlInsets'>;
/** `plain` stacks rows; `grouped` draws them as one card of edge-to-edge rows. */
type ListPresentation = 'plain' | 'grouped';
/** Separator style between the rows of a `grouped` List. */
type ListSeparators = 'auto' | 'inset' | 'full' | 'none';
/** A stretch-aligned vertical stack with optional gap, flex, fill, scroll, and dividers. */
declare function List({ children, selectionMode, landmark, ariaLabel, labelledBy, gap, flex, fill, hAlign, vAlign, scrollable, scrollClearance, frame, presentation, separators, maxHeight, minHeight, surface, inset, contentWidth, contentAlign, dividerSides, textInsets, controlInsets, className, id, hidden, rootAttributes, slot, }: ListProps): kerfjs.SafeHtml;

export { CssFlex, CssFlexKeyword, CssLength, HorizontalAlignment, List, type ListConfig, type ListContentWidth, type ListInset, type ListLandmark, type ListPresentation, type ListProps, type ListSelectionMode, type ListSeparators, type ListSurface, ListVerticalAlignment, ScrollClearance, Sides, UiGap };
```

## `@kerfjs/ui/list-action-row`

```ts
import { SafeHtml } from 'kerfjs';
import { L as ListIconTile } from './list-icon-tile-B8dr97OW.js';
export { a as ListIconTileColor, b as ListIconTileTone } from './list-icon-tile-B8dr97OW.js';
import { d as PopupMenuEntry, g as PopupMenuPlacement } from './popup-menu-KXD9MQr3.js';
import './css-values.js';
import './semantic-content-BbzjvSu9.js';

type ListActionRowRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-action'?: never;
    'data-item-id'?: never;
    'data-has-icon'?: never;
    'data-icon-tile'?: never;
    'data-icon-tile-tone'?: never;
    'data-multiline'?: never;
    'data-density'?: never;
    'data-divider'?: never;
    'data-busy'?: never;
    'data-trailing-visibility'?: never;
    'data-state'?: never;
    'data-selected'?: never;
    'data-pressed'?: never;
    'data-dragging'?: never;
    'data-drop-position'?: never;
}>;
type ListActionRowTrailingAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-action'?: never;
    'data-item-id'?: never;
    'data-kui-disabled'?: never;
    popoverTarget?: string;
    popoverTargetAction?: 'toggle' | 'show' | 'hide';
    'aria-controls'?: string;
    'aria-haspopup'?: 'dialog' | 'menu' | 'listbox' | 'tree' | 'grid' | 'true';
}>;
/** A trailing overflow `PopupMenu` rendered as the row's sibling trailing control. */
interface ListActionRowTrailingMenu {
    /** Accessible name of the icon-only menu trigger, such as `Actions for report.json`. */
    label: string;
    /** Decorative trigger icon, typically a `Ellipsis` `LucideIcon`. */
    icon: SafeHtml;
    /** The menu's commands, headings, and dividers; items dispatch their own `data-action`s. */
    items: readonly PopupMenuEntry[];
    /** Where the menu opens relative to its trigger. Defaults to `bottom-end`. */
    placement?: PopupMenuPlacement;
    disabled?: boolean;
}
interface ListActionRowTrailingButtonProps {
    trailingAction: string;
    trailingActionLabel: string;
    /** Decorative dormant content for the trailing button. Must not contain interactive descendants. */
    trailingActionIcon: SafeHtml;
    trailingActionDisabled?: boolean;
    trailingActionTitle?: string;
    trailingActionAttributes?: ListActionRowTrailingAttributes;
    trailingMenu?: never;
}
interface ListActionRowTrailingMenuProps {
    /** A trailing overflow menu in place of the trailing button. Import `@kerfjs/ui/popup-menu/register` once. */
    trailingMenu: ListActionRowTrailingMenu;
    trailingAction?: never;
    trailingActionLabel?: never;
    trailingActionIcon?: never;
    trailingActionDisabled?: never;
    trailingActionTitle?: never;
    trailingActionAttributes?: never;
}
interface ListActionRowCommonProps {
    /** Visible dormant content for the primary button. Must not contain interactive descendants. */
    label: string | SafeHtml;
    description?: string | SafeHtml;
    status?: string | SafeHtml;
    busy?: boolean;
    /** Row height: `standard` is 44px; `compact` is 36px (42px with `iconTile`), the height of a compact `ListItem`. */
    density?: 'default' | 'compact' | /** @deprecated Use default. */ 'standard';
    divider?: 'none' | 'before' | 'after' | 'both';
    /** Decorative dormant content for the primary button. Must not contain interactive descendants. */
    icon?: SafeHtml;
    /** Present `icon` in a filled 32px rounded tile with an 18px glyph: a quiet tone preset, or `{ color, foreground? }` for an application color. */
    iconTile?: ListIconTile;
    action: string;
    itemId?: string;
    selected?: boolean;
    pressed?: boolean;
    accessibleLabel?: string;
    title?: string;
    multiline?: boolean;
    state?: string;
    disabled?: boolean;
    tabIndex?: number;
    /** Render as an unanimated loading skeleton, disabling both actions: label, description, icon, and status text become skeletons; the `busy` indicator stays live. */
    placeholder?: boolean;
    /** Native HTML drag source (`draggable="true"` on the row root); a placeholder is never draggable. Pair with `wireListReorder` for pointer and keyboard reordering. */
    draggable?: boolean;
    /** Dim this row as one of the rows being dragged. */
    dragging?: boolean;
    /** Draw the insertion line at this row's leading (`before`) or trailing (`after`) block edge. */
    dropPosition?: 'before' | 'after';
    trailingActionVisibility?: 'always' | 'interaction';
    className?: string;
    rootAttributes?: ListActionRowRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/** Exactly one trailing control: a native button (`trailingAction*`) or an overflow menu (`trailingMenu`). */
type ListActionRowProps = ListActionRowCommonProps & (ListActionRowTrailingButtonProps | ListActionRowTrailingMenuProps);
declare function ListActionRow({ label, description, status, busy, density, divider, icon, iconTile, action, itemId, selected, pressed, accessibleLabel, title, multiline, state, disabled, tabIndex, placeholder, draggable, dragging, dropPosition, trailingAction, trailingActionLabel, trailingActionIcon, trailingActionDisabled, trailingActionTitle, trailingActionVisibility, trailingMenu, className, rootAttributes, trailingActionAttributes, slot, }: ListActionRowProps): SafeHtml;

export { ListActionRow, type ListActionRowProps, type ListActionRowTrailingMenu, ListIconTile };
```

## `@kerfjs/ui/list-item`

```ts
import { SafeHtml } from 'kerfjs';
import { L as ListIconTile } from './list-icon-tile-B8dr97OW.js';
export { a as ListIconTileColor, b as ListIconTileTone } from './list-icon-tile-B8dr97OW.js';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import './css-values.js';

type ListItemRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-action'?: never;
    'data-item-id'?: never;
    'data-has-icon'?: never;
    'data-has-description'?: never;
    'data-multiline'?: never;
    'data-density'?: never;
    'data-divider'?: never;
    'data-busy'?: never;
    'data-state'?: never;
    'data-kui-disabled'?: never;
    'data-icon-align'?: never;
    'data-icon-tile'?: never;
    'data-icon-tile-tone'?: never;
    'data-dragging'?: never;
    'data-drop-position'?: never;
    'data-highlighted'?: never;
}>;
interface ListItemProps {
    label: string | SafeHtml;
    /** App-owned supporting text rendered in the component's stable label stack. */
    description?: string | SafeHtml;
    icon?: SafeHtml;
    /** Present `icon` in a filled 32px rounded tile with an 18px glyph: a quiet tone preset, or `{ color, foreground? }` for an application color. */
    iconTile?: ListIconTile;
    /** Dormant author content at the row's end; a placeholder renders it as a skeleton. */
    trailing?: KerfUiContent;
    /** Dormant status metadata rendered before trailing content; a placeholder renders it as a skeleton. */
    status?: string | SafeHtml;
    /** Show a progress indicator and expose the row as busy without replacing its content; a placeholder keeps the indicator. */
    busy?: boolean;
    density?: 'default' | 'compact' | 'spacious' | /** @deprecated Use default. */ 'standard';
    divider?: 'none' | 'before' | 'after' | 'both';
    selected?: boolean;
    /** Delegated action. Omit it for an undimmed, non-interactive display row. */
    action?: string;
    itemId?: string;
    className?: string;
    pressed?: boolean;
    accessibleLabel?: string;
    title?: string;
    multiline?: boolean;
    /** Alignment of an icon beside a wrapped label. Defaults to its first line. */
    multilineIconAlign?: 'first-line' | 'center';
    state?: string;
    disabled?: boolean;
    tabIndex?: number;
    /** Render the row as an unanimated loading skeleton, disabling its action: label, description, icon, status, and trailing content become skeletons; the `busy` indicator stays live. */
    placeholder?: boolean;
    /**
     * Native HTML drag source (`draggable="true"`); a placeholder is never
     * draggable. Pair with `wireListReorder` for pointer and keyboard
     * reordering. A static row (no `action`) also needs an `itemId`: it becomes
     * its own focus stop (Alt+Shift+ArrowUp/ArrowDown moves it) and drags only
     * from its own surface, so trailing controls keep their own keys and
     * pointer behavior (KF-JN5PSE).
     */
    draggable?: boolean;
    /**
     * Tint a static row (no `action`) to call it out, such as the current
     * value among settings. Highlight is visual: carry its meaning in the row's
     * content or a control's state. Interactive rows use `selected` or
     * `pressed` instead.
     */
    highlighted?: boolean;
    /** Dim this row as one of the rows being dragged. */
    dragging?: boolean;
    /** Draw the insertion line at this row's leading (`before`) or trailing (`after`) block edge. */
    dropPosition?: 'before' | 'after';
    rootAttributes?: ListItemRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
interface ListItemLinkProps extends Omit<ListItemProps, 'action' | 'pressed'> {
    /** Native destination for this navigation row. */
    href: string;
    /** Open in a new tab with a safe rel and announce that behavior. */
    external?: boolean;
    action?: never;
    pressed?: never;
}
declare function ListItem({ label, description, icon, iconTile, trailing, status, busy, density, divider, selected, action, itemId, className, pressed, accessibleLabel, title, multiline, multilineIconAlign, state, disabled, tabIndex, placeholder, draggable, dragging, dropPosition, highlighted, rootAttributes, slot, }: ListItemProps): SafeHtml;
/** A navigation row with native link activation and ListItem geometry. */
declare function ListItemLink({ href, external, label, description, icon, iconTile, trailing, status, busy, density, divider, selected, itemId, className, accessibleLabel, title, multiline, multilineIconAlign, state, disabled, tabIndex, placeholder, draggable, dragging, dropPosition, rootAttributes, slot, }: ListItemLinkProps): SafeHtml;

export { ListIconTile, ListItem, ListItemLink, type ListItemLinkProps, type ListItemProps };
```

## `@kerfjs/ui/list-inset-control`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { S as Sides } from './sides-BPSWde0A.js';

interface ListInsetControlProps {
    /** Control(s) that own their own border and padding (e.g. an input, a `wa-*`). */
    children: KerfUiContent;
    /** Physical inset sides in canonical top/right/bottom/left order. Defaults to all sides. */
    sides?: Sides;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * Insets a control into a pane/list content region: an 8px inline margin (so its
 * edges line up with `.kui-content` items) and a stretch flex row with an 8px gap.
 * Use it for controls that carry their own border and padding but no outer margin
 * — the wrapper adds only the alignment margin and layout, not a second inset.
 */
declare function ListInsetControl({ children, sides, className, slot, rootAttributes, }: ListInsetControlProps): kerfjs.SafeHtml;

export { ListInsetControl, type ListInsetControlProps, Sides };
```

## `@kerfjs/ui/list-inset-text`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { S as Sides } from './sides-BPSWde0A.js';

type ListInsetTextRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-sides'?: never;
}>;
interface ListInsetTextProps {
    /** Text (or inline content) that carries no margin, border, or padding of its own. */
    children: KerfUiContent | string;
    /** Physical inset sides in canonical top/right/bottom/left order. Defaults to all sides. */
    sides?: Sides;
    className?: string;
    /** Safe `data-*` metadata; component-owned structural attributes stay protected. */
    rootAttributes?: ListInsetTextRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * Gives bare text the content-item geometry — an 8px inline margin, a 1px
 * transparent border, and 8px padding — so a plain string lines up with
 * bordered `.kui-content` items (its text edge lands at the same 17px inset).
 * Use it for text elements that have no margin, border, or padding of their own.
 * Pass `sides="rl"` to keep the horizontal inset but drop the vertical box
 * space for tight text layout.
 */
declare function ListInsetText({ children, sides, className, rootAttributes, slot, }: ListInsetTextProps): kerfjs.SafeHtml;

export { ListInsetText, type ListInsetTextProps, Sides };
```

## `@kerfjs/ui/content-item`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { CssColor } from './css-values.js';
import { S as SemanticTone } from './semantic-tone-CdW013KF.js';
import { S as SurfaceTint, a as SurfaceTintScheme } from './surface-tint-DQgYCaP9.js';
import { BackdropImagePosition, BackdropImageParallax, BackdropImageBlur, BackdropImageScrim } from './backdrop-image.js';
import './extension-attributes-CnqvBmj3.js';

/**
 * Base surface treatment, semantic status colors, or `brand-loud`: the solid
 * brand fill with its on-loud foreground (a transcript's own messages).
 */
type ContentItemAppearance = 'transparent' | 'surface' | 'brand-loud' | SemanticTone;
/**
 * A chat-bubble layout for transcripts: the item fits its content up to 80%
 * of the row and sits at the `start` (other participants) or `end` (the
 * person's own messages) of the line.
 */
type ContentItemBubble = 'start' | 'end';
/** Whether the item's always-reserved 1px border is transparent or visible. */
type ContentItemFrame = 'none' | 'framed';
/** Corner shape: the 12px rounded rectangle or the 22px pill. */
type ContentItemShape = 'rounded' | 'pill';
/** `single` uses an option; `multiple` uses a grid row; `toggle` uses a pressed button. */
type ContentItemSelectionMode = 'none' | 'single' | 'multiple' | 'toggle';
/** One card-owned lead image in the containing feed's shared scrollport. */
interface ContentItemMedia {
    src: string;
    alt: string;
    srcset?: string;
    sizes?: string;
    /** Width divided by height; reserves the image block before it loads. Default 16/9. */
    aspectRatio?: number;
    position?: BackdropImagePosition;
    /** Default subtle (35% lag); set none for a static lead image. */
    parallax?: BackdropImageParallax;
    /** App-supplied soft copy; its opacity changes, never its blur filter. */
    blurredSrc?: string;
    /** Shared BackdropImage blur behavior; use instead of `blurredSrc`. */
    blur?: BackdropImageBlur;
    /**
     * Skip offscreen media painting in long feeds while retaining card geometry.
     * A large scroll jump paints newly visible heroes blank for a frame.
     */
    deferOffscreen?: boolean;
    /** Color the image dissolves into and the card body continues on. */
    fadeTo?: CssColor;
    /** Content layered over the image, including native controls. */
    overlay?: KerfUiContent;
    /** Dim the image behind overlay content. */
    scrim?: BackdropImageScrim;
    /** Extend the image to the card's top, left, and right inner edges. */
    edgeToEdge?: boolean;
}
type ContentItemRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-appearance'?: never;
    'data-outlined'?: never;
    'data-bubble'?: never;
    'data-grid-row'?: never;
    'data-media-state'?: never;
    'data-media-edge'?: never;
    'data-media-fade'?: never;
    'data-kui-tint'?: never;
    'data-kui-tint-accent'?: never;
    'data-dragging'?: never;
    'data-drop-position'?: never;
}>;
type ContentItemInteractiveRootAttributes = Readonly<ContentItemRootAttributes & {
    'data-action'?: never;
    'data-item-id'?: never;
    'data-interactive'?: never;
    'data-selected'?: never;
    'data-disabled'?: never;
    'data-selection-mode'?: never;
    'data-kui-pressed'?: never;
}>;
interface ContentItemBaseProps {
    /**
     * Coordinated background, border, and foreground colors. `transparent`
     * preserves the surrounding surface; `surface` paints the base surface;
     * semantic values match StateBanner. Defaults to `transparent`.
     */
    appearance?: ContentItemAppearance;
    /** Reserved lead image with a per-image scroll timeline. Wire the containing root with `wireContentItems`. */
    media?: ContentItemMedia;
    /** App-sampled image color, scoped to this card once its image loads. */
    tint?: SurfaceTint;
    /**
     * Scope this surface and its subtree to the light or dark palette, whatever
     * the page's scheme (a light card on a dark page). A `tint` already sets
     * its scheme; pass `scheme` alone for the plain palette, or with a tint
     * only when they agree.
     */
    scheme?: SurfaceTintScheme;
    /** Item content; a plain string is allowed for bare copy. */
    children?: KerfUiContent | string;
    /**
     * `framed` paints the standard neutral border in the 1px the item always
     * reserves, so framing never changes geometry. Frame only an item that
     * marks a real distinction. Defaults to `none` (transparent border).
     */
    frame?: ContentItemFrame;
    /** Remove block padding and block borders while retaining inline geometry. */
    flush?: boolean;
    /** Corner shape. Defaults to `rounded`. */
    shape?: ContentItemShape;
    /**
     * Lay the item out as a chat bubble: content width up to 80% of the row,
     * at the `start` or `end` of the line. Pair `end` with `brand-loud` for the
     * person's own messages. Omit for an ordinary full-width item.
     */
    bubble?: ContentItemBubble;
    /** Native hover tooltip. */
    title?: string;
    /**
     * Names the item as a distinct region (`role="region"`). Omit it for an
     * ordinary item, which stays a non-landmark grouping.
     */
    ariaLabel?: string;
    /**
     * Makes the item a programmatic focus target (`tabindex="-1"`, never a tab
     * stop), for example the preferred initial focus of a NavStack view when
     * combined with `data-nav-focus` in `rootAttributes`.
     */
    focusTarget?: boolean;
    /** Keep the standard focus outline visible, such as for a drop target. */
    outlined?: boolean;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
type ContentItemProps = ContentItemBaseProps & ({
    interactive?: false;
    action?: never;
    itemId?: never;
    selectionMode?: never;
    selected?: never;
    disabled?: never;
    draggable?: never;
    dragging?: never;
    dropPosition?: never;
    /** Opt into keyboard (`0`) or programmatic (`-1`) focus. */
    tabIndex?: 0 | -1;
    /**
     * A non-selectable row of a multi-select `List` or `Grid`: renders
     * `role="row"` around a `gridcell`, with no `aria-selected` and no
     * Tab stop of its own, for content between selectable rows (an
     * activity group, a "messages skipped" divider). Its controls stay
     * reachable by Tab; arrow keys skip it.
     */
    gridRow?: boolean;
    /** Existing static `data-*` metadata remains available. */
    rootAttributes?: ContentItemRootAttributes;
} | {
    /** Enable a keyboard reachable card; wire `wireContentItems` once on its containing root. */
    interactive: true;
    /** Delegated action dispatched by pointer, Enter, or Space. */
    action: string;
    itemId?: string;
    selectionMode?: ContentItemSelectionMode;
    selected?: boolean;
    disabled?: boolean;
    /** Enable pointer and keyboard reordering for a card with an `itemId` and `wireListReorder`. */
    draggable?: boolean;
    /** Dim the card while it is being dragged. */
    dragging?: boolean;
    /** Draw an insertion line before or after the card. */
    dropPosition?: 'before' | 'after';
    tabIndex?: never;
    /** An interactive item is already a row in a multi-select grid. */
    gridRow?: never;
    /** Safe app metadata; interaction attributes are component-owned. */
    rootAttributes?: ContentItemInteractiveRootAttributes;
});
/**
 * One self-contained `.kui-content` child: an 8px inline margin, a real 1px
 * border (transparent unless `framed`), 8px padding, and a rounded or pill
 * radius. It owns that whole geometry, so wrappers must not add more.
 */
declare function ContentItem({ appearance, media, tint, scheme, children, frame, flush, shape, bubble, title, ariaLabel, focusTarget, outlined, tabIndex, gridRow, interactive, action, itemId, selectionMode, selected, disabled, draggable, dragging, dropPosition, className, rootAttributes, slot, }: ContentItemProps): kerfjs.SafeHtml;

export { ContentItem, type ContentItemAppearance, type ContentItemBubble, type ContentItemFrame, type ContentItemMedia, type ContentItemProps, type ContentItemSelectionMode, type ContentItemShape, SemanticTone };
```

## `@kerfjs/ui/value-table`

```ts
import * as kerfjs from 'kerfjs';
import { SafeHtml } from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength } from './css-values.js';

interface ValueTableRowProps {
    label: string | SafeHtml;
    value: string | SafeHtml;
    icon?: SafeHtml;
    className?: string;
    /** Render the value as an unanimated loading skeleton, keeping the field label. */
    placeholder?: boolean;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
declare function ValueTableRow({ label, value, icon, className, placeholder, slot, rootAttributes, }: ValueTableRowProps): SafeHtml;

/** `columns` keeps label and value side by side; `stacked` puts each value under its label. */
type ValueTablePresentation = 'columns' | 'stacked';
/** Table width below which columns stack: `compact` is 512px, `narrow` 576px. */
type ValueTableStackBelow = 'compact' | 'narrow';
interface ValueTableProps {
    label: string;
    /** Compact row spacing for metadata-dense surfaces. */
    density?: 'default' | 'compact';
    /**
     * Minimum width of the label column (for example `px(160)`); the value then
     * takes the rest of the row. Omitted, label and value share the row by
     * content.
     */
    labelWidth?: CssLength;
    /** Side-by-side columns (default) or values stacked under their labels. */
    presentation?: ValueTablePresentation;
    /**
     * Stack the rows only while the table itself is narrower than the preset,
     * so one table reads as columns in a wide dialog and stacks on a phone.
     */
    stackBelow?: ValueTableStackBelow;
    className?: string;
    children: KerfUiContent;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
declare function ValueTable({ label, density, labelWidth, presentation, stackBelow, className, children, slot, rootAttributes, }: ValueTableProps): kerfjs.SafeHtml;

export { ValueTable, type ValueTablePresentation, type ValueTableProps, ValueTableRow, type ValueTableRowProps, type ValueTableStackBelow };
```

## `@kerfjs/ui/tab-bar-item`

```ts
import { SafeHtml } from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { M as MiddleTruncateKeep, a as MiddleTruncatePriority } from './split-middle-BNI0Rni-.js';

type TabBarItemRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-action'?: never;
    'data-tab-id'?: never;
    'data-selected'?: never;
    'data-tab-clipped'?: never;
    'data-tab-dragging'?: never;
    'data-tab-drop-position'?: never;
    'data-attention'?: never;
    'data-drop-target'?: never;
    'data-name-overflow'?: never;
    'data-name-truncate'?: never;
    'data-name-truncate-priority'?: never;
    'data-disabled'?: never;
}>;
type TabBarItemPresentation = 'pill' | 'segmented' | 'icon-only';
type TabBarItemSize = 'default' | 'compact';
type TabBarItemNameOverflow = 'ellipsis' | 'visible';
/**
 * Where an ellipsizing name places its ellipsis: `end` (default) keeps the
 * start, `start` keeps the tail (a run id at the end of a session name), and
 * `middle` keeps the start and a suffix (a file path's last segment).
 */
type TabBarItemNameTruncate = 'end' | 'middle' | 'start';
/**
 * The suffix `nameTruncate="middle"` selects: a number of trailing
 * characters, or `segment` (default) for the last path segment, or the last
 * 10 characters when the name has no separator.
 */
type TabBarItemNameTruncateKeep = MiddleTruncateKeep;
/** Which part wins in a narrow middle-truncated tab; defaults to `head`. */
type TabBarItemNameTruncatePriority = MiddleTruncatePriority;
interface TabBarItemProps {
    id: string;
    name: string;
    /** Optional quieter line below the name, also exposed as the accessible description. */
    description?: string;
    selected?: boolean;
    /** Keep the visible name while excluding the tab from selection, focus, closing, and reordering. */
    disabled?: boolean;
    /** DOM ID of the role=tab button, for an application-owned tabpanel's aria-labelledby. */
    tabId?: string;
    /** DOM ID of the application-owned tabpanel controlled by this tab. */
    panelId?: string;
    /** Emphasize the visible tab name with the attention color token. */
    attention?: boolean;
    /** Highlight this tab as the target of a drag over its content. */
    dropTarget?: boolean;
    /** Show the tab's close button (default `true`); `false` makes a fixed tab. */
    closable?: boolean;
    /** Keep close mounted but unavailable, with this explanation on the close control and tab. */
    closeDisabledReason?: string;
    /** Enable pointer and keyboard reordering, including while the tab is pending. */
    draggable?: boolean;
    leading?: KerfUiContent;
    trailing?: KerfUiContent;
    /** Visual treatment within a TabBar. Icon-only tabs retain `name` as their accessible name. */
    presentation?: TabBarItemPresentation;
    /** Compact tabs use the 32px application-rail height. */
    size?: TabBarItemSize;
    /** Maximum visible label width in CSS pixels before ellipsis. */
    labelMaxWidth?: number;
    /**
     * `'ellipsis'` (default): in a narrowing intrinsic TabBar the tab gives up
     * width by ellipsizing its name down to a few characters before the strip
     * scrolls, and `wireTabBars` gives a truncated tab its full name as a
     * `title`. `'visible'` keeps the full name up to the width of its strip.
     * Use TabBar `allocation="content"` to keep every tab at its natural width,
     * even when a tab exceeds the strip.
     */
    nameOverflow?: TabBarItemNameOverflow;
    /**
     * Where an ellipsizing name (`nameOverflow="ellipsis"`) places its
     * ellipsis: `end` (default), `start` to keep its tail, or `middle` to keep
     * its start and a suffix (`nameTruncateKeep`). Two tabs whose names differ
     * only at the end stay distinguishable. For left-to-right names. The full
     * name stays the tab's accessible name and, when truncated, its `title`.
     */
    nameTruncate?: TabBarItemNameTruncate;
    /** The suffix `nameTruncate="middle"` keeps (default `segment`). */
    nameTruncateKeep?: TabBarItemNameTruncateKeep;
    /** `head` (default) keeps a head sliver; `suffix` keeps the full suffix. */
    nameTruncatePriority?: TabBarItemNameTruncatePriority;
    /** Decorative dormant content for the close button. Must not contain interactive descendants. */
    closeIcon?: SafeHtml;
    selectAction?: string;
    closeAction?: string;
    className?: string;
    /** Render as an unanimated loading skeleton, disabling select/close and dragging. */
    placeholder?: boolean;
    /**
     * Named and still opening: the tab is known but its content is loading.
     * Keeps `name` visible in the quiet text color and as the tab's accessible
     * name, shows `trailing` (for example a `LoadingSpinner`), and marks the
     * tab `aria-busy`. Unlike `placeholder` it stays selectable — the
     * application shows placeholder content in its panel until loading
     * completes. Close stays disabled. Pass `draggable` to enable reordering
     * while pending. The pill keeps its live geometry, so swapping it in place
     * does not shift the bar.
     * `placeholder` wins when both are set.
     */
    pending?: boolean;
    rootAttributes?: TabBarItemRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
declare function TabBarItem({ id, name, description, selected, disabled, tabId, panelId, attention, dropTarget, closable, closeDisabledReason, draggable, leading, trailing, presentation, size, labelMaxWidth, nameOverflow, nameTruncate, nameTruncateKeep, nameTruncatePriority, closeIcon, selectAction, closeAction, className, placeholder, pending, rootAttributes, slot, }: TabBarItemProps): SafeHtml;

export { TabBarItem, type TabBarItemNameOverflow, type TabBarItemNameTruncate, type TabBarItemNameTruncateKeep, type TabBarItemNameTruncatePriority, type TabBarItemPresentation, type TabBarItemProps, type TabBarItemSize };
```

## `@kerfjs/ui/tab-bar`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

type TabActivation = 'automatic' | 'manual';
type TabBarAllocation = 'intrinsic' | 'fill' | 'content';
type TabBarPresentation = 'rail' | 'segmented' | 'inspector';
/** A segmented strip's outline: a pill track, or the shared control radius. */
type TabBarShape = 'pill' | 'rounded';
type TabBarTrailingPlacement = 'separate' | 'adjacent';
/** Tablist width where segmented TabBarItems switch to icon-only. */
type TabBarIconOnlyAt = 'wide' | 'narrow' | 'compact';
interface TabBarProps {
    id: string;
    label: string;
    children: KerfUiContent;
    leading?: KerfUiContent;
    /** Tab-local action: one ToolbarControlGroup, Kerf Button, or Web Awesome button. */
    trailing?: KerfUiContent;
    /**
     * Action pinned to the far edge of the bar. Combine with an adjacent `trailing`
     * action when the tab-local and workspace-level actions must remain distinct.
     * Accepts one ToolbarControlGroup, Kerf Button, or Web Awesome button.
     */
    end?: KerfUiContent;
    className?: string;
    /**
     * Keyboard activation mode for this strip, emitted as `data-tab-activation` for
     * `wireTabBars` to read (overrides its `activation` option). `'automatic'` (default)
     * selects on arrow / Home / End; `'manual'` moves roving focus only and the user
     * selects with Enter / Space / click — use it when selecting a tab is a heavy action.
     */
    activation?: TabActivation;
    /**
     * `intrinsic` (default) shrinks labels before scrolling. `fill` shares the
     * available width equally. `content` keeps each tab's natural width and scrolls,
     * including within tabs wider than the strip. It ignores per-tab label caps.
     */
    allocation?: TabBarAllocation;
    /** Named strip chrome for application rails, segmented tabs, or inspectors. */
    presentation?: TabBarPresentation;
    /**
     * A segmented strip's shape: `pill` (default), a pill track whose outer
     * tabs follow its ends, or `rounded`, a track at the shared control radius
     * (a field's or Button's) whose every tab is concentric with it, as in a
     * narrow sidebar. Other presentations ignore it.
     */
    shape?: TabBarShape;
    /** Switch segmented TabBarItems to icon-only at tablist widths of 832, 704, or 448px. Each tab needs a leading icon. */
    iconOnlyAt?: TabBarIconOnlyAt;
    /** Keep a trailing action beside the final tab or at the far edge of the bar. */
    trailingPlacement?: TabBarTrailingPlacement;
    /**
     * Settle at tab starts. `wireTabBars` reveals clipped focused tabs and new
     * controlled selections at their snap position. Use `'whole'` to hide
     * partially shown tabs. Oversized content-width tabs stay visible and can pan.
     */
    snapTabs?: boolean | 'whole';
    /** Give the selected intrinsic tab first claim on the strip's width. */
    prioritizeSelectedTab?: boolean;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/** Render a controlled tab strip. The application owns selection, order, and persistence. */
declare function TabBar({ id, label, children, leading, trailing, end, className, activation, allocation, presentation, shape, iconOnlyAt, trailingPlacement, snapTabs, prioritizeSelectedTab, slot, rootAttributes, }: TabBarProps): kerfjs.SafeHtml;

export { type TabActivation, TabBar, type TabBarAllocation, type TabBarIconOnlyAt, type TabBarPresentation, type TabBarProps, type TabBarShape, type TabBarTrailingPlacement };
```

## `@kerfjs/ui/wire-tab-bars`

```ts
import { TabActivation } from './tab-bar.js';
import 'kerfjs';
import './semantic-content-BbzjvSu9.js';
import './extension-attributes-CnqvBmj3.js';

/**
 * How a TabBar's tabs fit their strip, and how wide its fixed action zones
 * are, as `wireTabBars` reports it through `onFitChange`. Widths are CSS
 * pixels rounded to whole pixels.
 */
interface TabBarFit {
    /** The bar's `TabBar` `id` (`data-tab-bar-id`). */
    barId: string;
    /**
     * The tabs need more room than the strip has, so the strip scrolls and some
     * tab is at least partly out of view.
     */
    overflowing: boolean;
    /** Inline room the strip gives its tabs (its content box). */
    stripWidth: number;
    /** Inline extent the tabs occupy, from the first tab's start edge to the last tab's end edge. */
    tabsWidth: number;
    /**
     * `stripWidth - tabsWidth`: room the tabs leave unused, negative by the
     * amount they overflow. Intrinsic tabs ellipsize their names before the
     * strip scrolls, so `free` reaches 0 before `overflowing` turns true; under
     * `allocation="fill"` the tabs absorb the strip and `free` stays near 0.
     */
    free: number;
    /** Width of the `trailing` zone, 0 without one. */
    trailingWidth: number;
    /** Width of the `end` zone, 0 without one. */
    endWidth: number;
    /**
     * Pixels of selected-tab name or chrome currently missing from its
     * allocation. Respects the name's label cap. Reported for
     * `prioritizeSelectedTab` and `allocation="content"`. In content allocation,
     * this is the natural tab width beyond the strip's content width. Use it to
     * decide when a fixed action can yield room.
     */
    selectedTabShortfall?: number;
    /** Inline room inside the bar's padding: what its zones share. */
    barWidth: number;
    /**
     * Room the bar leaves unused between its packed zones (leading, tabs,
     * trailing) and the `end` zone, or the bar's end edge without one. Under
     * `trailingPlacement="adjacent"` the strip is only as wide as its tabs, so
     * this is the room an `end` action can grow into; with the default
     * placement the strip absorbs the room and this stays near 0.
     */
    endFree: number;
}

type TabReorderSource = 'pointer' | 'keyboard';
type TabDropPosition = 'before' | 'after';
interface TabReorder {
    barId: string;
    sourceId: string;
    targetId: string;
    position: TabDropPosition;
    source: TabReorderSource;
}

interface WireTabBarsOptions {
    onReorder: (change: TabReorder) => void;
    /**
     * How arrow / Home / End keys activate tabs (default `'automatic'`):
     * - `'automatic'` moves roving focus **and** selects the focused tab (clicks it).
     * - `'manual'` moves roving focus only; the user selects with Enter / Space / click
     *   (the ARIA Tabs manual-activation pattern). Use this when activation is a heavy or
     *   side-effecting action (e.g. a tab that loads a project) so arrowing through the
     *   strip doesn't trigger it on every tab.
     *
     * A per-bar `data-tab-activation="manual" | "automatic"` attribute (see the `TabBar`
     * `activation` prop) overrides this option for that strip.
     */
    activation?: TabActivation;
    /**
     * Report how each bar's tabs fit their strip and how wide its `trailing` and
     * `end` zones are: once per bar after wiring (and for each bar rendered
     * later), then on the next frame after any rounded value changes (a resize, an added or removed tab, a swapped
     * action). Use it to adapt app-owned zone content, such as swapping a wide
     * `end` action for a compact one while the tabs overflow, instead of
     * measuring the bar's parts yourself.
     */
    onFitChange?: (fit: TabBarFit) => void;
}
declare function reorderTabs<T>(items: readonly T[], getId: (item: T) => string, sourceId: string, targetId: string, position: TabDropPosition): T[];
/** Wire reordering and keyboard navigation while leaving controlled state in the application. */
declare function wireTabBars(root: HTMLElement | Document, { onReorder, activation, onFitChange }: WireTabBarsOptions): () => void;

export { TabActivation, type TabBarFit, type TabDropPosition, type TabReorder, type TabReorderSource, type WireTabBarsOptions, reorderTabs, wireTabBars };
```

## `@kerfjs/ui/wire-scroll-dividers`

```ts
/**
 * An app-owned scroll arrangement outside a `Pane`: the `id` of the element
 * that scrolls and the `id`s of the pinned chrome on each physical side of it.
 * Each named chrome element shows its divider on the side facing the scroller
 * while content is scrolled away beyond that side. Ids are resolved below the
 * wired root on every refresh, so a re-render that replaces an element keeps
 * the pairing.
 */
interface ScrollDividerTarget {
    /** The `id` of the scrolling element. */
    scroller: string;
    /** Chrome above the scroller: shows its bottom divider once scrolled down. */
    top?: string;
    /**
     * Chrome right of the scroller: shows its left divider while content is
     * hidden beyond the scroller's right edge (never when nothing overflows).
     */
    right?: string;
    /**
     * Chrome below the scroller: shows its top divider while content is hidden
     * beyond the scroller's bottom edge (never when nothing overflows).
     */
    bottom?: string;
    /** Chrome left of the scroller: shows its right divider once scrolled right. */
    left?: string;
}
interface WireScrollDividersOptions {
    /**
     * App-owned scroll arrangements to pair beyond the ones found by structure
     * (every `Pane`'s header and footer around its content, every `NavStack`'s
     * and `TabNavigator`'s chrome around its active region, and every `TabBar`
     * strip).
     */
    targets?: readonly ScrollDividerTarget[];
}
type Root = HTMLElement | Document;
/**
 * Wire scroll dividers below `root`: a divider between pinned chrome and the
 * content that scrolls beside it shows only while content is scrolled away
 * from that edge. Near edges (top, left) hide at the scroll start; far edges
 * (bottom, right) hide at the scroll end and whenever nothing overflows.
 *
 * The wiring only reports scroll state; each component draws its own divider
 * from it. It writes `data-scroll-overflow` (the edges with hidden content, in
 * canonical `t`/`r`/`b`/`l` order) on each scroller, and `data-scroll-divider`
 * (the sides to draw) on each paired chrome element:
 *
 * - every `Pane` with a header or footer: its header shows a bottom divider and
 *   its footer a top divider (drawn by the Pane, per its `chromeDividers`).
 *   The scroller is the content slot or the selected page of its sole PagedView;
 * - every `NavStack`'s top chrome and bottom toolbar around its active view,
 *   and every `TabNavigator`'s bar under its active scene: the chrome shows a
 *   bottom (top chrome) or top (bottom toolbar, bar) divider. The scroller is
 *   whichever element actually scrolls there: the view or scene itself, or,
 *   through a sole child with no chrome of its own on that edge, a `Pane`'s
 *   content or a nested `NavStack` / `TabNavigator` region (a Pane's own header
 *   or footer draws that boundary instead);
 * - every `TabBar` strip: the bar draws a divider on each side of the strip
 *   whose tabs are scrolled out of view;
 * - each app-owned `targets` pairing: a `Toolbar` or `List` named as chrome
 *   draws the divider on its facing side.
 *
 * It also measures every `Pane` header laid over its content
 * (`headerPresentation="overlay"`, with fixed chrome placement): it publishes
 * the header's border-box block size on the Pane root as the inherited
 * `--kui-scroll-clearance-block-start` context, and marks the root
 * `data-header-overlay="measured"`, which moves the header over the content
 * and has the content clear it. The measurement follows the header as it
 * wraps, zooms, or changes content, and both are restored before paint if a
 * re-render drops them.
 *
 * Structure is re-read after every DOM change below root that can change a
 * pairing — a structural element or target id added, removed, or re-classed;
 * mutations inside scrolled content (a row's class, a list's rows) do not
 * re-read it. Either way the scrollers are re-measured once the next frame
 * has laid out, before it paints, so a large render never forces a layout
 * (where `ResizeObserver` is missing, structure is measured at once and
 * content in the next animation frame) — and a re-render that drops the
 * attributes gets them back before paint.
 * Scroll is tracked with one capturing listener per registered root, and size
 * changes of each scroller and its children with a `ResizeObserver`. Overlapping registrations
 * share one attribute writer; each disposer removes its registration, and the
 * final disposer removes the wiring-owned attributes. See
 * `docs/23-app-layouts.md` §3.7.
 */
declare function wireScrollDividers(root: Root, { targets }?: WireScrollDividersOptions): () => void;

export { type ScrollDividerTarget, type WireScrollDividersOptions, wireScrollDividers };
```

## `@kerfjs/ui/wire-overlay-sheets`

```ts
/**
 * Give every resizable core `kerfjs/overlay` bottom sheet opened in
 * `container` the resize grabber a `resizable` `DialogSurface` sheet has: a
 * `role="separator"` at the sheet's top edge that resizes its visible height
 * by drag or keyboard (arrows, Page Up/Down, Home, End), between
 * `--kui-overlay-sheet-min-height` (160px) and the sheet's cap below the top
 * safe area. A sheet opts in with the `kui-overlay-sheet-resizable` class
 * (`overlay()` and the promise dialogs alike) and opens at its content
 * height each time.
 *
 * kerf appends each overlay to its `container` (`document.body` by
 * default), so call this once per container you open sheets in. The grabber
 * is `data-morph-preserve` and returns to the top of the sheet after each
 * re-render of the overlay's content. Requires
 * `@kerfjs/ui/overlay-sheet.css`. Returns a disposer that removes every
 * grabber and stops watching.
 */
declare function wireOverlaySheets(container?: ParentNode): () => void;

export { wireOverlaySheets };
```

## `@kerfjs/ui/wire-list-reorder`

```ts
/** Which edge of the target row the moved rows land beside. */
type ListDropPosition = 'before' | 'after';
/** How the person asked for the move. */
type ListReorderSource = 'pointer' | 'keyboard';
/** The row the moved rows land beside, and on which side of it. */
interface ListReorderTarget {
    id: string;
    position: ListDropPosition;
}
/** One requested reorder. The application applies it to its own ordered state. */
interface ListReorder {
    /** The containing list's `data-list-id`, when it has one. */
    listId?: string;
    /** The moved rows' `itemId`s, in their current order. */
    sourceIds: string[];
    target: ListReorderTarget;
    source: ListReorderSource;
}
interface WireListReorderOptions {
    /** Apply the change synchronously (for example with `reorderListItems`) and re-render. */
    onReorder: (change: ListReorder) => void;
}
/**
 * Move `sourceIds` (kept in their current relative order) to `target`'s side
 * of the target row. Returns a new array; an unknown target, a target that is
 * itself being moved, or no known sources leave the order unchanged.
 */
declare function reorderListItems<T>(items: readonly T[], getId: (item: T) => string, sourceIds: readonly string[], target: ListReorderTarget): T[];
/**
 * Wire native drag-and-drop and Alt+Shift+ArrowUp/ArrowDown reordering for
 * draggable `ListItem`, `ListItemLink`, `ListActionRow`, `FramedListRow`, and
 * interactive `ContentItem` rows below `root`.
 * Rows reorder within their `List`, `FramedList`, or parent element and are identified by
 * `itemId`. Dragging a selected or pressed row moves every selected row of
 * its list. While a pointer drag is in progress the wiring paints the same
 * `data-dragging` / `data-drop-position` attributes the rows' `dragging` and
 * `dropPosition` props render. Order stays application state: `onReorder`
 * reports the change and the application re-renders. Returns a disposer.
 */
declare function wireListReorder(root: HTMLElement | Document, { onReorder }: WireListReorderOptions): () => void;

export { type ListDropPosition, type ListReorder, type ListReorderSource, type ListReorderTarget, type WireListReorderOptions, reorderListItems, wireListReorder };
```

## `@kerfjs/ui/wire-list-focus-scroll`

```ts
type Root = HTMLElement | Document;
/**
 * Bring a keyboard-focused row of a `scrollable` List below `root` fully into
 * view, focus ring included. Engines differ on how `focus()` scrolls a partly
 * hidden row: Chromium scrolls it to the nearest edge plus scroll padding,
 * Firefox waits until about half of it is hidden and then centers it, and
 * WebKit leaves it where it is. On `focusin`, when the newly focused element
 * matches `:focus-visible` and its ring crosses the nearest scrollable List's
 * clip, this calls `scrollIntoView({ block: 'nearest', inline: 'nearest' })`,
 * which honors the List's ring-room scroll padding in every engine. Pointer
 * focus is left alone, so a click never scrolls the row out from under the
 * pointer. Returns a disposer.
 */
declare function wireListFocusScroll(root: Root): () => void;

export { wireListFocusScroll };
```

## `@kerfjs/ui/wire-summary-rows`

```ts
/**
 * Give `SummaryRow` options in a `List selectionMode="single"` listbox the
 * listbox keyboard with one delegated listener set: the listbox is one Tab
 * stop (roving `tabindex` on the last focused option, else the selected one,
 * else the first), Up/Down/Home/End move focus between options, and
 * Enter/Space select the focused option by dispatching its click (Space on
 * release), so the app's ordinary delegated `data-action` click handler
 * changes the selection. The click mirrors the key's Shift, Ctrl, and Meta
 * state; Alt-modified keys and Ctrl/Meta-modified movement keys are left to
 * the platform. Kerf skips any key event that is already `defaultPrevented`,
 * so an app overrides a key by handling it first (on the option, in the
 * capture phase, or from a listener added to the same root before wiring) and
 * calling `preventDefault()`. A `semanticRole="group"` row is not managed.
 * Returns a disposer.
 */
declare function wireSummaryRows(root: HTMLElement): () => void;

export { wireSummaryRows };
```

## `@kerfjs/ui/nav-stack`

```ts
export { c as NavStack, d as NavStackBottomToolbarPresentation, e as NavStackChromePresentation, N as NavStackProps, f as NavStackToolbarConfig, a as NavStackView, g as NavStackViewBottomToolbar, h as NavStackViewToolbar } from './nav-stack-IKSMxo2A.js';
import 'kerfjs';
import './list.js';
import './semantic-content-BbzjvSu9.js';
import './extension-attributes-CnqvBmj3.js';
import './flex-alignment-4ms8ZbV8.js';
import './scroll-clearance-BikHljTc.js';
import './sides-BPSWde0A.js';
import './css-values.js';
import './pane.js';
import './anchor-name-BZ1rpxaw.js';
import './surface-tint-DQgYCaP9.js';
import './panel-toolbar-CEcHHDkn.js';
import './toolbar.js';
import './lucide-icon.js';
import 'lucide';
import './toolbar-text.js';
import './bound-text-APboV7wZ.js';
```

## `@kerfjs/ui/wire-nav-stack`

```ts
interface WireNavStackOptions {
    /** Invoked when the back control is activated. The app pops its own stack. */
    onBack?: () => void;
    /** Transition duration in ms (default 200). Set 0 to disable animation. */
    duration?: number;
}
/**
 * Animate a `NavStack`'s push/pop transitions and wire its back control. The app
 * owns the stack (a signal of `NavStackView[]`) and re-renders `NavStack` when it
 * changes; this helper slides the content and settles the chrome across each
 * change, moves focus into every new top view, restores that view's last focused
 * descendant on pop, and calls `onBack` when the back control is used. Mark a
 * preferred initial target with `data-nav-focus`; otherwise the first focusable
 * descendant (or the view itself) receives focus. Returns a disposer.
 */
declare function wireNavStack(root: Element, options?: WireNavStackOptions): () => void;

export { type WireNavStackOptions, wireNavStack };
```

## `@kerfjs/ui/split-view`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { N as NavStackProps, a as NavStackView } from './nav-stack-IKSMxo2A.js';
import { ResizableRegionProps } from './resizable-region.js';
import './list.js';
import './flex-alignment-4ms8ZbV8.js';
import './scroll-clearance-BikHljTc.js';
import './sides-BPSWde0A.js';
import './css-values.js';
import './pane.js';
import './anchor-name-BZ1rpxaw.js';
import './surface-tint-DQgYCaP9.js';
import './panel-toolbar-CEcHHDkn.js';
import './toolbar.js';
import './lucide-icon.js';
import 'lucide';
import './toolbar-text.js';
import './bound-text-APboV7wZ.js';

/**
 * The roomy list pane's `ResizableRegion`: its committed `size` and `min` /
 * `max` limits, plus the region configuration that forwards unchanged
 * (`separator`, `handleIcon`, `contentOverflow`, and collapse:
 * `collapsed`, `transitioning`, `collapseMotion`, `restoreControl`,
 * `restorePosition`). Omitted options keep the region's defaults.
 */
interface SplitViewResizable extends Pick<ResizableRegionProps, 'separator' | 'handleIcon' | 'contentOverflow' | 'collapsed' | 'transitioning' | 'collapseMotion' | 'restoreControl' | 'restorePosition'> {
    size: number;
    min: number;
    max: number;
}
/**
 * One compact view's top- and bottom-toolbar content and pinned footer (see
 * `NavStackView`).
 */
type SplitViewCompactViewToolbars = Pick<NavStackView, 'toolbar' | 'bottomToolbar' | 'footer'>;
/**
 * The compact `NavStack`'s configuration: its toolbar configuration, back
 * control, persistent bottom toolbar, chrome dividers, and chrome and
 * bottom-toolbar presentations forward to the stack, and `list` / `detail`
 * give each view its own toolbar groups.
 */
interface SplitViewCompactStack extends Pick<NavStackProps, 'toolbarConfig' | 'backIcon' | 'backText' | 'hideToolbar' | 'bottomToolbar' | 'chromeDividers' | 'chromePresentation' | 'bottomToolbarPresentation'> {
    /** Toolbar content for the list (root) view. */
    list?: SplitViewCompactViewToolbars;
    /** Toolbar content for the pushed detail view. */
    detail?: SplitViewCompactViewToolbars;
}
/**
 * The fixed list column's width: a size in CSS pixels, or that size capped
 * at a fraction of the SplitView's own width so a narrow container (a
 * dialog, a small window) always leaves the detail in view.
 */
type SplitViewListWidth = number | {
    /** Preferred width in CSS pixels. */
    size: number;
    /** Largest share of the SplitView's width, greater than 0 and at most 1. */
    maxFraction?: number;
};
interface SplitViewProps {
    id: string;
    label: string;
    /** The list (primary) pane. */
    list: KerfUiContent;
    /** The detail (secondary) pane. */
    detail: KerfUiContent;
    /**
     * Compact ("one pane at a time") classes — a handset or portrait tablet.
     * Derive from `deviceClass().value.compact`. When true the split collapses to
     * a `NavStack`: the list is the root and the detail is pushed over it.
     */
    compact?: boolean;
    /** In compact mode, whether the detail is currently pushed over the list. */
    detailActive?: boolean;
    /** Title/label for the list (compact NavStack root + region label). */
    listTitle?: string;
    /** Title/label for the detail (compact NavStack pushed view + region label). */
    detailTitle?: string;
    /** Back label for the compact NavStack (default "Back"). */
    backLabel?: string;
    /** Compact NavStack configuration and per-view toolbars. */
    compactStack?: SplitViewCompactStack;
    /** A resizable separator on roomy classes (min/max px). Omit for a fixed split. */
    resizable?: SplitViewResizable;
    /**
     * The fixed split's list column width (default 320px). A number is CSS
     * pixels; `{ size, maxFraction }` caps it at that share of the SplitView's
     * width. A resizable split sizes its list with `resizable` instead.
     */
    listWidth?: SplitViewListWidth;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A list-detail split. On roomy classes it shows both panes side
 * by side with an optional resizable separator; on compact classes it collapses
 * to a `NavStack` (list → detail). See `docs/23-app-layouts.md` §3.2. Compose the
 * resizable wiring with `wireResizableRegions` and the compact back with
 * `wireNavStack`.
 */
declare function SplitView({ id, label, list, detail, compact, detailActive, listTitle, detailTitle, backLabel, compactStack, resizable, listWidth, className, slot, rootAttributes, }: SplitViewProps): kerfjs.SafeHtml;

export { SplitView, type SplitViewCompactStack, type SplitViewCompactViewToolbars, type SplitViewListWidth, type SplitViewProps, type SplitViewResizable };
```

## `@kerfjs/ui/pane`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { S as ScrollClearance } from './scroll-clearance-BikHljTc.js';
import { A as AnchorName } from './anchor-name-BZ1rpxaw.js';
import { CssColor } from './css-values.js';
import { S as SurfaceTint, a as SurfaceTintScheme } from './surface-tint-DQgYCaP9.js';

/**
 * What clear (fully transparent) chrome fades in as content scrolls beneath
 * it: `none` stays clear; `material` fades in the translucent chrome
 * material; `surface` fades in the opaque surface. The fade tracks the scroll
 * over `scrollEdgeDistance` (opacity only), from the scroll state
 * `wireScrollDividers` reports; unwired, the chrome stays clear.
 */
type ScrollEdge = 'none' | 'material' | 'surface';

/**
 * Logical pane sides: where a {@link Pane} can show a separator and where it can
 * compensate for a device safe-area inset.
 */
type PaneSeparatorSide = 'block-start' | 'block-end' | 'inline-start' | 'inline-end';
/** Semantic root elements supported by {@link Pane}. */
type PaneElement = 'article' | 'aside' | 'div' | 'main' | 'section';
/** Semantic elements supported by the scrolling content slot. */
type PaneContentElement = 'div' | 'main' | 'nav' | 'section';
type PaneRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-fill'?: never;
    'data-separator-block-start'?: never;
    'data-separator-block-end'?: never;
    'data-separator-inline-start'?: never;
    'data-separator-inline-end'?: never;
    'data-safe-area-block-start'?: never;
    'data-safe-area-block-end'?: never;
    'data-safe-area-inline-start'?: never;
    'data-safe-area-inline-end'?: never;
    'data-chrome-placement'?: never;
    'data-chrome-dividers'?: never;
    'data-appearance'?: never;
    'data-background'?: never;
    'data-kui-tint'?: never;
    'data-kui-tint-accent'?: never;
    'data-deep-inset'?: never;
    'data-outlined'?: never;
    'data-scroll-clearance'?: never;
    'data-header-presentation'?: never;
    'data-header-material'?: never;
    'data-scroll-edge'?: never;
    'data-scroll-edge-distance'?: never;
    'data-header-overlay'?: never;
    'data-compact-header'?: never;
    'data-compact-footer'?: never;
    'data-compact-header-open'?: never;
    'data-compact-footer-open'?: never;
}>;
/** How a Pane's header and footer relate to its scrolling content. */
type PaneChromePlacement = 'fixed' | 'auto';
/**
 * How a header or footer behaves when the pane's container presents
 * compactly (a `NavStack` view, a `TabNavigator` scene, a full-screen dialog,
 * or a compact `Workbench`): `fixed` stays docked and shrinks the content
 * area; `scroll` sits inline with the content (a footer settles at the end
 * and scrolls past when the content is longer); `overlay` lies over the
 * content on the chrome material, shown only while the app opens it.
 */
type PaneCompactChrome = 'fixed' | 'scroll' | 'overlay';
/** The compact chrome policy for a Pane's header and footer. */
interface PaneCompactChromePolicy {
    header?: PaneCompactChrome;
    footer?: PaneCompactChrome;
}
/**
 * When a Pane draws the divider between its pinned header or footer and its
 * scrolling content: `scroll` while content is scrolled away beneath that
 * chrome, as `wireScrollDividers` reports; `always`; or `none`.
 */
type PaneChromeDividers = 'scroll' | 'always' | 'none';
/**
 * How a Pane's header relates to its scrolling content: `docked` in its own
 * row above the content, or `overlay` laid over the content's top edge on the
 * translucent chrome material, so content scrolls visibly beneath it.
 * `clear` lays it over
 * the same edge fully transparent, for chrome over imagery: legibility comes
 * from glass control groups or a scrim, and with `scrollEdge="material"` the
 * chrome material fades in once content scrolls beneath it.
 */
type PaneHeaderPresentation = 'docked' | 'overlay' | 'clear';
/** Background treatment of the Pane's scrolling work surface. */
type PaneAppearance = 'default' | 'sunken';
/** Whether a Pane's scrolling content keeps the browser's scroll anchoring. */
type PaneScrollAnchoring = 'auto' | 'none';
interface PaneProps {
    /** Optional fixed chrome above the scrolling content, arranged vertically. */
    header?: KerfUiContent;
    /** The pane's primary vertical, scrolling content stack. */
    children?: KerfUiContent;
    /** Optional fixed chrome below the scrolling content. */
    footer?: KerfUiContent;
    /**
     * Fill the height of a parent with a definite height, such as an app root
     * (`.kui-app-root`), a `SizedRegion`, or a grid cell, or take the rest of a
     * flex column. The header and footer stay pinned and the content scrolls
     * between them, as in a NavStack view or Workbench region (which fill their
     * Pane without this prop). Defaults to false: the pane takes its content's
     * height.
     */
    fill?: boolean;
    /**
     * Whether the header and footer stay pinned around the scrolling content.
     * `fixed` (default) always pins them. `auto` pins them while the pane is
     * tall enough, and below 480px of height (30rem, so it scales with the text
     * size) lets the whole pane scroll as one column, so tall chrome can never
     * squeeze the content to nothing.
     */
    chromePlacement?: PaneChromePlacement;
    /**
     * The divider under the header and over the footer, where they meet the
     * scrolling content. Omitted defaults to `scroll` for a plain pane and
     * `always` for `appearance="sunken"`. `scroll` shows the header's divider only
     * while the content is scrolled down, and the footer's only while more
     * content lies below — never when the content fits — once
     * `wireScrollDividers` (`@kerfjs/ui/wire-scroll-dividers`) is wired above
     * the pane; unwired, neither shows. `always` shows both; `none` neither.
     * The line is drawn inside the chrome, so no state moves the content.
     */
    chromeDividers?: PaneChromeDividers;
    /**
     * `docked` (default) gives the header its own row above the scrolling
     * content. `overlay` lays the header over the content's top edge on the
     * translucent chrome material (`--kui-chrome-material`, opaque under
     * `prefers-reduced-transparency`, forced colors, or without
     * `backdrop-filter`), so content scrolls visibly beneath it. Once
     * `wireScrollDividers` (`@kerfjs/ui/wire-scroll-dividers`) is wired above
     * the pane it measures the header and publishes its height as the
     * `--kui-scroll-clearance-block-start` context, which the content adds to
     * its block-start padding and `scroll-padding` without any
     * `scrollClearance` prop, so the first item, and anything focused or
     * scrolled into view, rests clear of the header. Until then, and with
     * `chromePlacement="auto"`, the header stays docked. Keep overlay header
     * text in the normal text color: quiet text can fall below AA over the
     * content passing beneath it.
     */
    /**
     * What the header and footer do when the pane's container presents
     * compactly (default `fixed`); roomy containers ignore it. The container
     * interprets it, so set it on panes inside a `NavStack`, `TabNavigator`,
     * full-screen dialog, or `Workbench`.
     */
    compactChrome?: PaneCompactChromePolicy;
    /**
     * Which `overlay` compact chrome is showing. The app owns it and flips it
     * from a control the person can reach while the chrome is hidden.
     */
    compactChromeOpen?: {
        header?: boolean;
        footer?: boolean;
    };
    headerPresentation?: PaneHeaderPresentation;
    /**
     * With `headerPresentation="clear"`, `material` fades the chrome material
     * in behind the header once content scrolls beneath it (default `none`).
     */
    scrollEdge?: ScrollEdge;
    /**
     * The scroll distance, in CSS pixels, over which the scroll edge fades in
     * (default 60).
     */
    scrollEdgeDistance?: number;
    /** Paint the scrolling work surface with the shared lowered-surface color. */
    appearance?: PaneAppearance;
    /**
     * Paint the whole pane, header and footer included, in an app-chosen color
     * (`uiColor('surface-raised')`, `fillColor('#1f2a44')`, or `colorVar(…)`
     * from `@kerfjs/ui/css-values`). It replaces the appearance's fill: a sunken
     * pane drops its lowered color and grain. Omitted, the pane keeps its
     * default (transparent, or the sunken surface). Forced colors paint
     * `Canvas`. Keep text at AA over the color; a dark color needs a matching
     * tint or dark tones for its content.
     */
    background?: CssColor;
    /**
     * A scoped tint: `{ color, scheme }`, the app's color and the scheme it
     * belongs to. The pane paints the tinted surface (unless `background` is
     * set) and its whole subtree, chrome material and quiet fills included,
     * re-derives its surface and text tokens from the color with lightness
     * clamped to keep text at WCAG AA. Without relative color syntax, or under
     * `prefers-contrast: more`, the scope keeps the plain palette in the
     * declared scheme.
     */
    tint?: SurfaceTint;
    /**
     * Scope this surface and its subtree to the light or dark palette, whatever
     * the page's scheme (a light card on a dark page). A `tint` already sets
     * its scheme; pass `scheme` alone for the plain palette, or with a tint
     * only when they agree.
     */
    scheme?: SurfaceTintScheme;
    /**
     * Clear chrome that lies over the scrolling content's block-start and/or
     * block-end edge, such as a `DialogSurface` floating footer over a filling
     * Pane. The content scroller adds the inherited
     * `--kui-scroll-clearance-block-*` context that chrome publishes to its block
     * padding and `scroll-padding`, so content scrolls visibly beneath the chrome
     * while its first and last items (and anything focused or scrolled into
     * view) can still rest clear of it. Defaults to none.
     */
    scrollClearance?: ScrollClearance;
    /** Add 8px to every side of scrolling content (default: false). */
    deepInset?: boolean;
    /** Opt into keyboard (`0`) or programmatic (`-1`) focus on the Pane root. */
    tabIndex?: 0 | -1;
    /**
     * Names the Pane root as a CSS anchor (`anchor-name`): a dashed ident such
     * as `--app-main`. A surface that docks to a named anchor, such as a
     * `PopoverDialogSurface` with the same `anchorName`, then docks to this
     * pane, so the app names its main column without CSS. A Workbench work
     * area, panel, or NavStack view takes it through its `PaneConfig`.
     */
    anchorName?: AnchorName;
    /**
     * The scrolling content's CSS scroll anchoring (`overflow-anchor`). `auto`
     * (the default) keeps the browser's anchoring, which holds visible content
     * still when something above it grows or shrinks. `none` opts the pane
     * out: use it for a pane whose own edits insert or remove rows above the
     * reader, where Safari can apply a late anchoring jump on an unrelated
     * reflow, such as an inspector. A Workbench panel, work area, or NavStack
     * view takes it through its `PaneConfig`.
     */
    scrollAnchoring?: PaneScrollAnchoring;
    /** Keep the standard focus outline visible, such as for a drop target. */
    outlined?: boolean;
    /** Root semantics. Defaults to `div`. */
    element?: PaneElement;
    /** Scrolling content semantics. Defaults to `div`. */
    contentElement?: PaneContentElement;
    /** Independent logical-edge separator lines. Defaults to none. */
    separators?: readonly PaneSeparatorSide[];
    /**
     * Sides on which the pane may compensate for a device safe-area inset.
     * Defaults to every side: the pane pads its slots for each side that still
     * reaches an unsafe screen edge, as its surrounding layout reports, while its
     * background and separators paint through. List only the sides an app-owned
     * layout places at a screen edge, or pass `[]` to opt out.
     */
    safeAreaEdges?: readonly PaneSeparatorSide[];
    id?: string;
    /** Accessible name for a landmark root such as `aside` or `main`. */
    label?: string;
    /** Accessible name for a landmark scrolling slot such as `nav`. */
    contentLabel?: string;
    className?: string;
    headerClassName?: string;
    contentClassName?: string;
    footerClassName?: string;
    /** Safe `data-*` metadata; Pane-owned structural attributes remain protected. */
    rootAttributes?: PaneRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A pane's configuration, apart from its content and root styling hooks: the props a
 * composite that renders a `Pane` for the app (a Workbench panel or work area,
 * or a CollapsiblePanel) forwards, so the app configures that pane instead of
 * styling it. An omitted or `undefined` field keeps the composite's default.
 */
type PaneConfig = Pick<PaneProps, 'contentElement' | 'contentLabel' | 'contentClassName' | 'separators' | 'safeAreaEdges' | 'chromeDividers' | 'compactChrome' | 'compactChromeOpen' | 'headerPresentation' | 'scrollEdge' | 'scrollEdgeDistance' | 'appearance' | 'background' | 'tint' | 'deepInset' | 'scrollClearance' | 'tabIndex' | 'outlined' | 'anchorName' | 'scrollAnchoring'>;
/**
 * An unpadded application column with optional fixed header/footer slots and one
 * scrolling vertical content owner. Separator lines are independently opt-in on
 * each logical edge, so the same component works as a sidebar, main area,
 * inspector, or dialog column.
 */
declare function Pane({ header, children, footer, fill, chromePlacement, chromeDividers, compactChrome, compactChromeOpen, headerPresentation, scrollEdge, scrollEdgeDistance, appearance, background, tint, scheme, deepInset, scrollClearance, tabIndex, anchorName, scrollAnchoring, outlined, element, contentElement, separators, safeAreaEdges, id, label, contentLabel, className, headerClassName, contentClassName, footerClassName, rootAttributes, slot, }: PaneProps): kerfjs.SafeHtml;

export { Pane, type PaneAppearance, type PaneChromeDividers, type PaneChromePlacement, type PaneCompactChrome, type PaneCompactChromePolicy, type PaneConfig, type PaneContentElement, type PaneElement, type PaneHeaderPresentation, type PaneProps, type PaneScrollAnchoring, type PaneSeparatorSide, ScrollClearance, type ScrollEdge, SurfaceTint, SurfaceTintScheme };
```

## `@kerfjs/ui/workbench`

```ts
import { SafeHtml } from 'kerfjs';
import { b as NavPane, N as NavStackProps, a as NavStackView } from './nav-stack-IKSMxo2A.js';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { ListConfig } from './list.js';
import { PaneConfig } from './pane.js';
import { ResizableRegionSeparator, ResizableRegionCollapseMotion, ResizableRegionContentOverflow, ResizableRegionPresentation, ResizableRegionRestorePosition } from './resizable-region.js';
import { a as PanelToolbar, c as PanelBottomToolbar, b as PanelChromePlacement, d as PanelToggle } from './panel-toolbar-CEcHHDkn.js';
import { ToolbarConfig } from './toolbar.js';
import './css-values.js';
import './surface-tint-DQgYCaP9.js';
import './toolbar-text.js';
import './bound-text-APboV7wZ.js';
import './flex-alignment-4ms8ZbV8.js';
import './scroll-clearance-BikHljTc.js';
import './sides-BPSWde0A.js';
import './anchor-name-BZ1rpxaw.js';
import './lucide-icon.js';
import 'lucide';

/** The standard toggle a Workbench renders for a panel (see {@link PanelToggle}). */
type WorkbenchPanelToggle = PanelToggle;
/**
 * A Workbench panel's top toolbar, composed by the Workbench so its groups can
 * follow the panel's open state (see {@link PanelToolbar} for the roles).
 * A collapsed rail's marked groups and toggle go to the leading edge of
 * `mainToolbar` (left rail) or its trailing edge (right rail); a collapsed
 * drawer's go to the trailing edge of `mainBottomToolbar`, else to a
 * `FloatingToolbar` in the work area's bottom-end corner.
 */
type WorkbenchPanelToolbar = PanelToolbar;
type WorkbenchPanelBottomToolbar = PanelBottomToolbar;
/**
 * The work area's top toolbar; collapsed rails add their groups to it. Its
 * configuration forwards to its `Toolbar`. It draws no divider of its own by
 * default: the work area's `Pane` draws one under its header chrome, wherever
 * that chrome ends, while `main` is scrolled (`mainPane.chromeDividers`).
 */
interface WorkbenchMainToolbar extends ToolbarConfig {
    label: string;
    /** The work area's title, usually an extra-large `ToolbarText`. */
    title?: KerfUiContent;
    /** Groups after the title. */
    leading?: KerfUiContent;
    center?: KerfUiContent;
    /** Groups at the trailing edge, before a collapsed right rail's groups. */
    trailing?: KerfUiContent;
    /**
     * Groups after a collapsed right rail's groups, so they stay outermost,
     * such as a dialog's close control.
     */
    end?: KerfUiContent;
}
/**
 * The work area's bottom toolbar; a collapsed drawer adds its groups to it.
 * Its configuration forwards to its `Toolbar`. It draws no divider of its own
 * by default: the work area's `Pane` draws one over its footer chrome while
 * more of `main` lies below (`mainPane.chromeDividers`).
 */
interface WorkbenchMainBottomToolbar extends ToolbarConfig {
    label: string;
    leading?: KerfUiContent;
    center?: KerfUiContent;
    trailing?: KerfUiContent;
}
/**
 * Whether the work area's header or footer chrome stays pinned (`fixed`),
 * scrolls away with the content (`scroll`), or stays pinned while the work
 * area is tall enough and scrolls with the content when it is short (`auto`,
 * the Pane's `chromePlacement="auto"`; it applies to the pinned header and
 * footer together).
 */
type WorkbenchChromePlacement = PanelChromePlacement;

/**
 * The Workbench container breakpoint below which a panel presents as an
 * overlay: `narrow` (704px or less) or `compact` (448px or less) — the same
 * breakpoints as `ResizableRegion`'s `responsiveFillAt` — or `never` to keep
 * it inline at every width.
 */
type WorkbenchResponsiveOverlayAt = 'compact' | 'narrow' | 'never' | number;
/**
 * How wide a rail's overlay is in a compact (448px or less) Workbench: `inset`
 * fills the Workbench less a dismiss margin on the side away from the rail's
 * edge, so a press beside it closes it; `full` fills the Workbench.
 */
type WorkbenchCompactOverlay = 'inset' | 'full';
/** Drag-resize limits for a resizable Workbench panel, in px. */
interface WorkbenchPanelResizable {
    /** Smallest size (default 180 for a rail, 120 for the drawer). */
    min?: number;
    /** Largest size (default 480). */
    max?: number;
}
/** Region sizing, collapse, and presentation shared by either panel body. */
interface WorkbenchPanelBase {
    /** Whether the panel is currently collapsed (the app owns this). */
    collapsed?: boolean;
    /**
     * Rail width, or drawer height, in px. Overrides the CSS default. For a
     * resizable panel it is the current size (default 280 for a rail, 220 for
     * the drawer), clamped to the limits; the app owns it and `wireWorkbench`
     * reports each resize.
     */
    size?: number;
    /**
     * Opt in to drag and keyboard resizing on the panel's inner separator:
     * `true` for the default limits, or `{ min, max }`. Off by default. Pair it
     * with `wireWorkbench` from `@kerfjs/ui/wire-workbench`.
     */
    resizable?: boolean | WorkbenchPanelResizable;
    /**
     * Accessible name for the panel region, in title style. A resizable
     * panel's handle is named "Resize {label}", or "Resize Left Rail" /
     * "Resize Right Rail" / "Resize Bottom Drawer" without one.
     */
    label?: string;
    /** Opt into keyboard (`0`) or programmatic (`-1`) focus on the panel region. */
    tabIndex?: 0 | -1;
    /** Keep the standard focus outline visible while this panel is expanded. */
    outlined?: boolean;
    separator?: ResizableRegionSeparator;
    collapseMotion?: ResizableRegionCollapseMotion;
    contentOverflow?: ResizableRegionContentOverflow;
    presentation?: ResizableRegionPresentation;
    /**
     * Present the panel as an overlay, without a separator, below a Workbench
     * container breakpoint, and inline above it. `compact` and `narrow` use
     * CSS container queries; a positive number is a pixel threshold measured
     * by `wireWorkbench` and requires a `collapsed` signal. A rail overlays from its side at full
     * height, over the work area and an open drawer; the bottom drawer
     * overlays the bottom of the work-area column. Rails default to `narrow`
     * (pass `never` to keep one inline); the drawer defaults to inline.
     */
    responsiveOverlayAt?: WorkbenchResponsiveOverlayAt;
    /**
     * Whether the panel presents as an overlay right now. Render the `overlay`
     * signal `wireWorkbench` writes for the panel (`overlaid={overlay.value}`);
     * while it is true and the panel is open, its toolbar toggle shows its
     * `overlayLabel`. It changes nothing else: the presentation itself stays
     * `presentation` and `responsiveOverlayAt`.
     */
    overlaid?: boolean;
    /**
     * A rail's overlay width in a compact Workbench (default `inset`: the
     * Workbench less `--kui-workbench-overlay-dismiss-margin`, 44px). Ignored
     * by the drawer.
     */
    compactOverlay?: WorkbenchCompactOverlay;
    /**
     * Control shown while collapsed, in a safe-area-aware corner of the
     * Workbench (not the viewport); the bottom drawer's sits in the work-area
     * column. Prefer `toolbar.toggle`, which the Workbench relocates into the
     * work area's toolbar (or this corner when that toolbar is absent).
     */
    restoreControl?: SafeHtml;
    restorePosition?: ResizableRegionRestorePosition;
}
/** The original static panel body: one toolbar, optional fixed chrome, and one Pane. */
interface WorkbenchStaticPanel extends WorkbenchPanelBase, NavPane<WorkbenchPanelToolbar, WorkbenchPanelBottomToolbar> {
    /** The composed toolbar; marked groups and its toggle relocate on collapse. */
    toolbar?: WorkbenchPanelToolbar;
    headerPlacement?: WorkbenchChromePlacement;
    footerPlacement?: WorkbenchChromePlacement;
    navStack?: never;
}
/** A panel whose active NavStack view supplies the toolbar, fixed header, and scroll body. */
interface WorkbenchNavigationPanel extends WorkbenchPanelBase {
    navStack: Omit<NavStackProps, 'panelToggle' | 'hideToolbar' | 'className' | 'slot'>;
    /** Supplies the standard toggle; active view groups precede it and may relocate on collapse. */
    toolbar: Omit<WorkbenchPanelToolbar, 'title' | 'leading' | 'center' | 'trailing'> & {
        toggle: NonNullable<WorkbenchPanelToolbar['toggle']>;
    };
    content?: never;
    header?: never;
    headerList?: never;
    headerPlacement?: never;
    footer?: never;
    footerList?: never;
    bottomToolbar?: never;
    footerPlacement?: never;
    pane?: never;
}
/** A collapsible Workbench side rail or bottom drawer. */
type WorkbenchPanel = WorkbenchStaticPanel | WorkbenchNavigationPanel;
/** A pushed view, with optional reuse of a static panel's content and chrome. */
type WorkbenchCompactNavigationView = NavStackView | {
    key: string;
    panel: WorkbenchStaticPanel;
    /** Use a centered stack title in place of the panel's title markup. */
    title?: string;
};
/** Controlled compact presentation of the work area. */
interface WorkbenchCompactNavigation extends Pick<NavStackProps, 'backLabel' | 'backIcon' | 'backText' | 'toolbarConfig'> {
    /** Render the signal set by wireWorkbench, or supply your own state. */
    active: boolean;
    /** Views above the built-in main view, oldest first, with unique keys. */
    views: readonly WorkbenchCompactNavigationView[];
}
interface WorkbenchProps {
    /**
     * The Workbench's `id`. Each panel's `id` derives from it —
     * `<id>-left-rail`, `<id>-right-rail`, `<id>-bottom-drawer` — so a toggle
     * can name the panel it shows and hides with `aria-controls`.
     */
    id: string;
    label: string;
    /** The central work area. */
    main: KerfUiContent;
    /**
     * The work area's top toolbar. A collapsed left rail's marked groups
     * and toggle lead it; a collapsed right rail's trail it. With it, `main`
     * renders in a `Pane` below the toolbar.
     */
    mainToolbar?: WorkbenchMainToolbar;
    /**
     * Fixed content under `mainToolbar` — supporting copy such as a
     * description — divided from the scrolling `main` below it.
     */
    mainHeader?: KerfUiContent;
    /**
     * Fixed content over `mainBottomToolbar` — a status line or a resource
     * toolbar — divided from the scrolling `main` above it.
     */
    mainFooter?: KerfUiContent;
    /**
     * The work area's bottom toolbar. A collapsed drawer's marked groups and
     * toggle trail it; without it they float in the work area's corner.
     */
    mainBottomToolbar?: WorkbenchMainBottomToolbar;
    /**
     * Whether `mainToolbar` and `mainHeader` stay pinned (`fixed`, default),
     * scroll away with `main` (`scroll`) — useful where large text would leave
     * pinned chrome little room — or stay pinned while the work area is tall
     * enough and scroll with `main` when it is short (`auto`).
     */
    mainHeaderPlacement?: WorkbenchChromePlacement;
    /** The same for `mainFooter` and `mainBottomToolbar` (default `fixed`). */
    mainFooterPlacement?: WorkbenchChromePlacement;
    /**
     * Configuration for the work area's `Pane` (`contentElement`,
     * `contentLabel`, `separators`, `safeAreaEdges`, `chromeDividers`), which it has whenever it
     * has a toolbar, `mainHeader`, or `mainFooter`; without that chrome, `main`
     * renders as given and this is ignored. Omitted or `undefined` fields keep
     * the `Pane` defaults.
     */
    mainPane?: PaneConfig;
    /** Accessible name for the central region when it needs its own landmark. */
    mainLabel?: string;
    /** Opt into keyboard (`0`) or programmatic (`-1`) focus on the central region. */
    mainTabIndex?: 0 | -1;
    /** Keep the standard focus outline visible on the central region. */
    mainOutlined?: boolean;
    /**
     * Configuration for the `List` that holds `mainHeader` (`gap`, `hAlign`,
     * `vAlign`, `dividerSides`, `textInsets`, `controlInsets`). Omitted or
     * `undefined` fields keep the defaults (no divider: the work area's
     * `Pane` draws the line under its header chrome).
     */
    mainHeaderList?: ListConfig;
    /**
     * The same for the `List` that holds `mainFooter` (no divider by default:
     * the work area's `Pane` draws the line over its footer chrome).
     */
    mainFooterList?: ListConfig;
    leftRail?: WorkbenchPanel;
    rightRail?: WorkbenchPanel;
    bottomDrawer?: WorkbenchPanel;
    /** Replace the right rail with pushed views at the compact breakpoint. */
    compactNavigation?: WorkbenchCompactNavigation;
    /**
     * Minimum width, in px, the work area keeps beside the inline rails, fixed
     * or `resizable` (default 320; `0` turns it off). Resizing a rail stops
     * where the work area would drop below it, and inline rails shrink
     * proportionally when the Workbench gets narrower. Workbenches without a
     * rail ignore it.
     */
    mainMinSize?: number;
    /**
     * Minimum height, in px, the work area keeps above an inline bottom drawer,
     * fixed or `resizable` (default 120; `0` turns it off) — the drawer's
     * counterpart of `mainMinSize`. Resizing the drawer stops where the work
     * area would drop below it, and the drawer shrinks when the Workbench gets
     * shorter. Workbenches without a drawer ignore it.
     */
    mainMinHeight?: number;
    /** Dim the work area below any open overlay and absorb outside presses; off by default. */
    overlayBackdrop?: boolean;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * The Xcode-like multi-panel workspace: a collapsible left rail, right rail, and
 * bottom drawer around a central work area (any absent). Collapsing snaps the
 * panel's track to zero in one reflow while its fixed-size content slides out via
 * a composited transform — the instant-width / sliding-content technique, so the
 * work area relayouts once, not per frame. Bottom-drawer content stays anchored
 * to the shell's stable bottom edge throughout that transition. The app owns
 * each `collapsed` flag; the collapse is pure CSS. A collapsed panel renders
 * `inert` and `aria-hidden`, so neither Tab nor assistive technology reaches
 * controls that have slid out of view or an empty landmark (its restore control
 * lives outside it and stays reachable). A panel may opt in to drag and keyboard resizing with
 * `resizable`, which `wireWorkbench` drives. See `docs/23-app-layouts.md` §3.3.
 */
declare function Workbench({ id, label, main, leftRail: configuredLeftRail, rightRail: configuredRightRail, bottomDrawer, compactNavigation, mainToolbar: configuredMainToolbar, mainHeader, mainFooter, mainBottomToolbar, mainHeaderPlacement, mainFooterPlacement, mainPane, mainLabel, mainTabIndex, mainOutlined, mainHeaderList, mainFooterList, mainMinSize, mainMinHeight, overlayBackdrop, className, slot, rootAttributes, }: WorkbenchProps): SafeHtml;

export { Workbench, type WorkbenchChromePlacement, type WorkbenchCompactNavigation, type WorkbenchCompactNavigationView, type WorkbenchCompactOverlay, type WorkbenchMainBottomToolbar, type WorkbenchMainToolbar, type WorkbenchNavigationPanel, type WorkbenchPanel, type WorkbenchPanelBottomToolbar, type WorkbenchPanelResizable, type WorkbenchPanelToggle, type WorkbenchPanelToolbar, type WorkbenchProps, type WorkbenchResponsiveOverlayAt, type WorkbenchStaticPanel };
```

## `@kerfjs/ui/wire-workbench`

```ts
import { Signal, ReadonlySignal } from 'kerfjs';
import { DeviceClass } from './device-class.js';
import { WireNavStackOptions } from './wire-nav-stack.js';

/** A Workbench panel slot, named after its `WorkbenchProps` prop. */
type WorkbenchPanelKey = 'leftRail' | 'rightRail' | 'bottomDrawer';

interface WireWorkbenchCompactNavigation extends WireNavStackOptions {
    /** Container width, inclusive. Named breakpoints scale with the root font. */
    at?: 'compact' | 'narrow' | number;
    /** App-owned state rendered as Workbench's compactNavigation.active. */
    active: Signal<boolean>;
}

/** Minimal `localStorage`-shaped store, so the persistence hook is testable. */
interface WorkbenchStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}
/** One Workbench panel's app-owned state. */
interface WireWorkbenchPanel {
    /**
     * The app-owned size signal a `resizable` panel renders as its `size`.
     * `wireWorkbench` writes each committed resize here; collapsing never
     * touches it, so an expanded panel returns at the size it had. Omit it for
     * a panel that is not resizable.
     */
    size?: Signal<number>;
    /**
     * When set with `size`, the size is loaded from and saved to `storage`
     * under this key, so the panel remembers the user's size.
     */
    storageKey?: string;
    /**
     * The app-owned signal the panel renders as its `collapsed`. With it (and
     * `dismissOverlays`, on by default) `wireWorkbench` treats the panel as a
     * transient overlay while it presents as one: it collapses when its
     * `responsiveOverlayAt` breakpoint begins to apply and gets its inline state
     * back when the breakpoint stops applying, an open overlay takes focus and
     * keeps Tab inside it, and it closes on Escape or a press outside it.
     */
    collapsed?: Signal<boolean>;
    /**
     * Treat presses in a portal surface launched by this panel (for example a
     * body-level menu or dialog) as inside it. The predicate receives each Node
     * in the press's composed path; return true for the portal root. Ordinary
     * presses outside the panel and its allowed surfaces still dismiss it.
     */
    keepOpenOn?: (target: Node) => boolean;
    /**
     * Keep the panel open as the overlay when its `responsiveOverlayAt`
     * breakpoint begins to apply while it holds focus, instead of collapsing
     * it: a narrowing window then never takes away the field the user is
     * editing. An inspector or form panel opts in; a navigator usually does not.
     */
    keepFocusedOpen?: boolean;
    /**
     * An app-owned signal `wireWorkbench` keeps equal to whether the panel
     * presents as an overlay right now, whether through `presentation:
     * "overlay"` or its `responsiveOverlayAt` breakpoint. Render it as the
     * panel's `overlaid`, so the panel's toggle can show its `overlayLabel`.
     * Written only with `collapsed` and `dismissOverlays`.
     */
    overlay?: Signal<boolean>;
}
/** A resize the user made, after `wireWorkbench` wrote it to the size signal. */
interface WorkbenchResize {
    panel: WorkbenchPanelKey;
    size: number;
    source: 'keyboard' | 'pointer';
}
interface WireWorkbenchOptions {
    /** The `id` the `Workbench` was rendered with. */
    id: string;
    /**
     * The wired panels, keyed like the `Workbench` props. Render a panel given
     * a `size` with `resizable` and `size={panel.size.value}`, and one given a
     * `collapsed` signal with `collapsed={panel.collapsed.value}`.
     */
    panels: Partial<Record<WorkbenchPanelKey, WireWorkbenchPanel>>;
    /** Measure and wire the controlled compact main stack. */
    compactNavigation?: WireWorkbenchCompactNavigation;
    /**
     * When provided, resizing is suspended while `deviceClass.compact` is true —
     * the classes where rails become overlay drawers or are replaced.
     */
    deviceClass?: ReadonlySignal<DeviceClass>;
    /** Persistence store (default `globalThis.localStorage`, if present). */
    storage?: WorkbenchStorage;
    /** Keyboard step in px (default 16). */
    step?: number;
    /** Shift+arrow step in px (default 64). */
    largeStep?: number;
    /** Called after each committed resize. */
    onResize?: (change: WorkbenchResize) => void;
    /**
     * Treat the panels given a `collapsed` signal as transient overlays while
     * they present as overlays (default `true`), like `wireSidebar`'s compact
     * overlay: a panel whose `responsiveOverlayAt` breakpoint begins to apply
     * starts collapsed, with no collapse motion (unless its `keepFocusedOpen`
     * holds it open), and gets its inline collapsed
     * state back when the breakpoint stops applying (and on disposal); an open
     * overlay panel, responsive or `presentation: "overlay"`, closes on Escape
     * or a press that starts and ends outside it. A panel that opens as an
     * overlay takes focus on its first focusable control, and while it is open
     * Tab and Shift+Tab cycle through its controls instead of reaching the
     * work area it covers (the ARIA dialog pattern of `wireSidebar`'s compact
     * overlay); inline panels never move focus. Focus stranded in a closing
     * panel — however it closed, the app's own control inside it included —
     * returns to the control that had it when the panel opened, else to the
     * panel's restore control, else to a control outside the panel whose
     * `aria-controls` names it (each panel's `id` is its region id, e.g.
     * `studio-left-rail`) — the fallback for a panel already open at wire-up.
     * An opener inside a panel that has closed since is skipped. `false` leaves
     * every `collapsed` write and all focus handling to the app.
     */
    dismissOverlays?: boolean;
    /**
     * Keep overlays exclusive (default `true`), like `wireSidebar`'s
     * `exclusiveCompact`: when a panel opens while it presents as an overlay,
     * every other open overlay panel — rails and the bottom drawer alike —
     * closes, so one overlay never covers another's controls. Panels presenting
     * inline are never closed by it. Applies only with `dismissOverlays`.
     */
    exclusiveOverlays?: boolean;
}
/**
 * Wire a `Workbench`'s panels. For `resizable` panels given a `size` signal:
 * pointer drags and arrow / Shift+arrow / Home / End on each panel's
 * separator, clamped to the panel's limits and to the room that leaves the
 * work area its minimum width and height, committed to the app-owned size signals.
 * Optional persistence loads and saves each size; optional `deviceClass`
 * suspends resizing on compact classes. Collapse stays the app's `collapsed`
 * flag and never changes a size. For panels given a `collapsed` signal,
 * overlays are transient (`dismissOverlays`): a responsive overlay starts
 * collapsed, an open overlay takes focus and keeps Tab inside it, it closes
 * on Escape or an outside press, and
 * opening one overlay closes the others (`exclusiveOverlays`). Returns a disposer. See `docs/23-app-layouts.md` §3.3.
 */
declare function wireWorkbench(root: HTMLElement, { id, panels, compactNavigation, deviceClass, storage, step, largeStep, onResize, dismissOverlays, exclusiveOverlays, }: WireWorkbenchOptions): () => void;

export { type WireWorkbenchCompactNavigation, type WireWorkbenchOptions, type WireWorkbenchPanel, type WorkbenchPanelKey, type WorkbenchResize, type WorkbenchStorage, wireWorkbench };
```

## `@kerfjs/ui/collapsible-panel`

```ts
import { SafeHtml } from 'kerfjs';
import { P as PanelSide, a as PanelToolbar, b as PanelChromePlacement, c as PanelBottomToolbar, d as PanelToggle } from './panel-toolbar-CEcHHDkn.js';
export { e as collapsiblePanelToggleIcon } from './panel-toolbar-CEcHHDkn.js';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { ToolbarConfig } from './toolbar.js';
import { ListConfig } from './list.js';
import { PaneConfig } from './pane.js';
import { ResizableRegionSeparator, ResizableRegionCollapseMotion, ResizableRegionContentOverflow, ResizableRegionPresentation, ResizableRegionRestorePosition } from './resizable-region.js';
import './lucide-icon.js';
import 'lucide';
import './css-values.js';
import './sides-BPSWde0A.js';
import './flex-alignment-4ms8ZbV8.js';
import './scroll-clearance-BikHljTc.js';
import './anchor-name-BZ1rpxaw.js';
import './surface-tint-DQgYCaP9.js';

/** Which edge a {@link CollapsiblePanel} docks to. */
type CollapsiblePanelSide = PanelSide;
/** The standard toggle a panel toolbar renders (see {@link CollapsiblePanelToolbar}). */
type CollapsiblePanelToolbarToggle = PanelToggle;
/**
 * A panel's composed top toolbar. Its groups occupy `leading`, `center`, and
 * `trailing` while open; groups marked `relocateOnCollapse` and the standard
 * toggle move to the work-area toolbar through
 * {@link CollapsiblePanelRelocated} while it is collapsed.
 */
type CollapsiblePanelToolbar = PanelToolbar;
type CollapsiblePanelBottomToolbar = PanelBottomToolbar;
type CollapsiblePanelChromePlacement = PanelChromePlacement;
interface CollapsiblePanelToggleProps {
    /** The panel this toggle controls. */
    side: CollapsiblePanelSide;
    /** The panel's current collapsed state (drives the icon direction). */
    collapsed: boolean;
    /** `data-action` the button carries so `wireSidebar` can delegate its click. */
    action: string;
    /** The panel id the button targets (`data-tab-panel`-style: `data-collapsible-panel`). */
    panelId?: string;
    /** Accessible label; defaults to "Collapse"/"Expand". */
    label?: string;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A standard collapse/expand toggle button for a {@link CollapsiblePanel}: the
 * recognizable per-side icon (see {@link collapsiblePanelToggleIcon}) plus the
 * `data-action` / `aria-expanded` `wireSidebar` reads. Placement is the app's —
 * put it in the panel's own header (to collapse) and somewhere always-visible
 * (to expand while collapsed).
 */
declare function CollapsiblePanelToggle({ side, collapsed, action, panelId, label, className, slot, rootAttributes, }: CollapsiblePanelToggleProps): SafeHtml;
interface CollapsiblePanelProps {
    /** A stable id for the panel — `wireSidebar` targets it and toggles reference it. */
    id: string;
    /** Which edge the panel docks to: a left/right rail or a bottom drawer. */
    side: CollapsiblePanelSide;
    /** Whether the panel is currently collapsed (the app owns this signal). */
    collapsed?: boolean;
    /** Rail width or drawer height in px. Overrides the CSS default. */
    size?: number;
    /** Accessible label for the panel region. */
    label?: string;
    /** Opt into keyboard (`0`) or programmatic (`-1`) focus on the panel region. */
    tabIndex?: 0 | -1;
    /** Keep the standard focus outline visible while the panel is expanded. */
    outlined?: boolean;
    /** Panel content. */
    children?: KerfUiContent;
    /**
     * The panel's top toolbar, composed so its groups follow the panel's open
     * state. With it, `children` renders in a `Pane` below the toolbar; render
     * {@link CollapsiblePanelRelocated} in the app's work-area toolbar so the
     * marked groups and toggle stay reachable while the panel is collapsed.
     */
    toolbar?: CollapsiblePanelToolbar;
    /** Fixed content below a toolbar panel's top toolbar. */
    header?: KerfUiContent;
    headerList?: ListConfig;
    headerPlacement?: CollapsiblePanelChromePlacement;
    /** Fixed content above a toolbar panel's bottom toolbar. */
    footer?: KerfUiContent;
    footerList?: ListConfig;
    bottomToolbar?: CollapsiblePanelBottomToolbar;
    footerPlacement?: CollapsiblePanelChromePlacement;
    /**
     * Configuration for a `toolbar` panel's `Pane` (`contentElement`,
     * `contentLabel`, `separators`, `safeAreaEdges`, `chromeDividers`) — for example
     * `{ contentElement: 'nav', contentLabel: 'Sections' }` for a navigation
     * rail. Omitted or `undefined` fields keep the `Pane` defaults. Ignored
     * without a `toolbar`, where `children` renders as given.
     */
    pane?: PaneConfig;
    separator?: ResizableRegionSeparator;
    collapseMotion?: ResizableRegionCollapseMotion;
    contentOverflow?: ResizableRegionContentOverflow;
    presentation?: ResizableRegionPresentation;
    /** Control shown while collapsed, in a safe-area-aware corner of the panel's container (not the viewport). */
    restoreControl?: SafeHtml;
    restorePosition?: ResizableRegionRestorePosition;
    className?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A standalone collapsible side rail or bottom drawer, outside the full
 * {@link Workbench} shell. It owns only the presentation: a fixed-size content
 * area that stays laid out while the panel's track snaps to zero and the content
 * slides out via `transform` (one reflow, composited — the same technique
 * `Workbench` and the catalog sidebar use). Bottom-drawer content stays anchored
 * to the panel's fixed bottom edge, so the track cannot move its layout origin
 * underneath the transform transition. A collapsed panel renders `inert` (with
 * `aria-hidden`), so neither Tab, pointer, nor assistive technology reaches
 * content that has slid out of view; its `restoreControl` renders outside the
 * panel and stays reachable.
 * The app owns the `collapsed` signal;
 * pair it with `wireSidebar` for the toggle, focus, compact-overlay, keyboard,
 * and persistence semantics, and with `CollapsiblePanelToggle` for the standard
 * affordance. See `ui/docs/collapsible-panel.md` and `docs/23-app-layouts.md`.
 */
declare function CollapsiblePanel({ id, side, collapsed, size, label, tabIndex, outlined, children, toolbar, header, headerList, headerPlacement, footer, footerList, bottomToolbar, footerPlacement, pane, separator, collapseMotion, contentOverflow, presentation, restoreControl, restorePosition, className, rootAttributes, }: CollapsiblePanelProps): SafeHtml;
interface CollapsiblePanelRelocatedProps {
    /** The panel's `id`. */
    panelId: string;
    side: CollapsiblePanelSide;
    /** The panel's current collapsed state. */
    collapsed: boolean;
    /** The same `toolbar` the panel receives. */
    toolbar: CollapsiblePanelToolbar;
    /**
     * Density of the toolbar the groups are placed in, so the standard toggle
     * fits it (`compact` in a `density="compact"` toolbar). Defaults to
     * `default`.
     */
    density?: ToolbarConfig['density'];
}
/**
 * A collapsed {@link CollapsiblePanel}'s marked groups and standard
 * toggle, for the app's work-area toolbar — nothing while the panel is open.
 * Put it first in the leading zone for a left rail, last in the trailing zone
 * for a right rail, and last in a bottom toolbar (or a `FloatingToolbar`
 * `restoreControl`) for a bottom drawer. `wireSidebar` hands focus to it when
 * the panel closes from its own toggle.
 */
declare function CollapsiblePanelRelocated({ panelId, side, collapsed, toolbar, density, }: CollapsiblePanelRelocatedProps): SafeHtml;

export { CollapsiblePanel, type CollapsiblePanelBottomToolbar, type CollapsiblePanelChromePlacement, type CollapsiblePanelProps, CollapsiblePanelRelocated, type CollapsiblePanelRelocatedProps, type CollapsiblePanelSide, CollapsiblePanelToggle, type CollapsiblePanelToggleProps, type CollapsiblePanelToolbar, type CollapsiblePanelToolbarToggle };
```

## `@kerfjs/ui/wire-sidebar`

```ts
import { Signal, ReadonlySignal } from 'kerfjs';
import { DeviceClass } from './device-class.js';

/** Minimal `localStorage`-shaped store, so the persistence hook is testable. */
interface SidebarStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}
interface WireSidebarPanel {
    /** The panel id — matches `CollapsiblePanel`'s `id` and a toggle's `panelId`. */
    id: string;
    /** The app-owned collapsed signal. `wireSidebar` reads it (focus, overlay) and
     *  writes it (toggle, Escape, backdrop, persistence). */
    collapsed: Signal<boolean>;
    /** `data-action` value the panel's toggle button(s) carry. */
    toggleAction: string;
    /** When set, the panel's inline collapsed state is loaded from and saved to
     *  `storage` under this key (a persistence hook), so the panel remembers the
     *  user's inline choice. A compact overlay's open/closed state is transient
     *  and is never persisted. */
    storageKey?: string;
    /** The panel's inline (non-compact) collapsed state when `storage` holds no
     *  choice for it; wire-up seeds the signal with it. Defaults to the signal's
     *  own value. Set it when the app seeds the signal from the device class
     *  (`signal(device.value.compact)`) so a compact first render already starts
     *  collapsed while a later crossing to a wide class still restores this
     *  inline default. */
    inlineCollapsed?: boolean;
}
interface WireSidebarOptions {
    panels: readonly WireSidebarPanel[];
    /**
     * When provided, the sidebar adopts a compact **overlay** presentation while
     * `deviceClass.compact` is true: an open panel floats over the content with a
     * dismissable backdrop, Escape and backdrop-click collapse it, and focus is
     * trapped within the open panel (the ARIA dialog pattern). Without it the panel
     * is always inline.
     *
     * An overlay is transient and user-initiated: whenever the compact overlay
     * presentation begins (wire-up on a compact device, or a crossing from a wide
     * class), every panel starts collapsed so nothing blocks the page until the
     * user opens it. The inline state is remembered and restored when the device
     * crosses back to a wide class (and on disposal).
     */
    deviceClass?: ReadonlySignal<DeviceClass>;
    /** Compact devices either overlay the panels (default) or hide them in favor
     *  of an application-owned responsive replacement. */
    compactPresentation?: 'overlay' | 'hidden';
    /** Collapse the other panels when one opens in compact overlay mode. */
    exclusiveCompact?: boolean;
    /** Persistence store (default `globalThis.localStorage`, if present). */
    storage?: SidebarStorage;
}
/**
 * The reusable sidebar-semantics layer for {@link CollapsiblePanel}s: toggle
 * delegation with focus restore, focus-into on open, an optional compact overlay
 * (backdrop + Escape + focus trap) driven by {@link deviceClass}, and an optional
 * persistence hook. The app owns each `collapsed` signal and the layout; this wire
 * owns the interaction. Returns a disposer. See `ui/docs/collapsible-panel.md` and `docs/23-app-layouts.md`.
 */
declare function wireSidebar(root: HTMLElement, { panels, deviceClass, compactPresentation, exclusiveCompact, storage, }: WireSidebarOptions): () => void;

export { type SidebarStorage, type WireSidebarOptions, type WireSidebarPanel, wireSidebar };
```

## `@kerfjs/ui/tab-navigator`

```ts
import { SafeHtml } from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { PaneAppearance, ScrollEdge } from './pane.js';
import { CssColor } from './css-values.js';
import { S as SurfaceTint, a as SurfaceTintScheme } from './surface-tint-DQgYCaP9.js';
import './scroll-clearance-BikHljTc.js';
import './anchor-name-BZ1rpxaw.js';

interface TabNavigatorTabBase<Id extends string> {
    id: Id;
    label: string;
    /** Decorative icon shown above the label in the bottom bar. */
    icon?: SafeHtml;
    /** The tab's content — typically a `NavStack` so each tab keeps its own stack. */
    content: KerfUiContent;
    /** Background of this scene's scrolling work surface. */
    appearance?: PaneAppearance;
    /**
     * Paint this scene in an app-chosen color (a `@kerfjs/ui/css-values` color
     * builder). It replaces the appearance's fill. Forced colors paint `Canvas`.
     */
    background?: CssColor;
    /**
     * A scoped tint (`{ color, scheme }`) for this scene: its surfaces and every
     * descendant re-derive their surface and text tokens from the app's color
     * in the declared scheme, with lightness clamped to keep text at WCAG AA.
     */
    tint?: SurfaceTint;
    /**
     * Scope this surface and its subtree to the light or dark palette, whatever
     * the page's scheme (a light card on a dark page). A `tint` already sets
     * its scheme; pass `scheme` alone for the plain palette, or with a tint
     * only when they agree.
     */
    scheme?: SurfaceTintScheme;
    /** Add 8px to every side of a plain scene's scrolling content. */
    deepInset?: boolean;
    /** Opt into keyboard (`0`) or programmatic (`-1`) focus on this scene. */
    tabIndex?: 0 | -1;
    /** Keep the standard focus outline visible while this scene is active. */
    outlined?: boolean;
}
/** A tab with an optional count or short-status badge. */
interface TabNavigatorTabCountBadge {
    /**
     * Optional count or short status shown as a solid danger `Badge` at the
     * top-trailing corner of the tab icon (the iOS tab-bar badge). Omitted, `''`,
     * a count of 0 or less, or non-finite numbers render no badge, and a count
     * past `badgeMax` shows `99+`, as on Button. The visual badge is `aria-hidden`;
     * its meaning reaches assistive technology through `badgeLabel`.
     *
     * Pass `true` instead for the text-free dot (new content without a count).
     */
    badge?: string | number;
    /** The largest count shown before `badgeMax+` (default 99). */
    badgeMax?: number;
    /**
     * Localized phrase folded into the tab's accessible name as
     * `"<label>, <badgeLabel>"` (for example `"3 unread"` → `"Inbox, 3 unread"`).
     * Defaults to the badge text itself. Ignored when no badge renders.
     */
    badgeLabel?: string;
}
/** A tab with the text-free dot badge (new content without a count). */
interface TabNavigatorTabDotBadge {
    /**
     * `true` shows a solid danger dot `Badge` at the top-trailing corner of the
     * tab icon — the iOS tab-bar dot for new content without a count.
     */
    badge: true;
    /**
     * Required localized phrase folded into the tab's accessible name as
     * `"<label>, <badgeLabel>"` (for example `"New activity"` →
     * `"Feed, New activity"`). A dot has no text, so this is its only meaning.
     */
    badgeLabel: string;
}
/** One bottom-bar destination: its label, optional icon and badge, and content. */
type TabNavigatorTab<Id extends string = string> = TabNavigatorTabBase<Id> & (TabNavigatorTabCountBadge | TabNavigatorTabDotBadge);
/**
 * How a {@link TabNavigator}'s tab bar relates to the active scene: `docked`
 * below it, or `overlay` laid over its bottom edge on the translucent chrome
 * material, so the scene's content scrolls visibly beneath the bar.
 * `clear` lays it over
 * the same edge fully transparent, for chrome over imagery: legibility comes
 * from glass control groups or a scrim, and with `scrollEdge="material"` the
 * chrome material fades in once content scrolls beneath
 * it, until the scene scrolls to its end.
 */
type TabNavigatorBarPresentation = 'docked' | 'overlay' | 'clear';
interface TabNavigatorProps<Id extends string = string> {
    id: string;
    /** Accessible name for the tab bar. */
    label: string;
    tabs: readonly TabNavigatorTab<Id>[];
    /** The controlled active tab id (the app owns selection). */
    active: NoInfer<Id>;
    /**
     * The bar's top separator. `auto` (default) draws it against a sunken active
     * work surface and otherwise follows `chromeDividers`; `hidden` suppresses
     * the line, including a scroll divider.
     */
    separator?: 'auto' | 'hidden';
    /**
     * The line over the tab bar, where it meets the active scene. `scroll`
     * (default) shows it only while more of the scene's content lies below —
     * never at the scroll end or when the content fits — once
     * `wireScrollDividers` (`@kerfjs/ui/wire-scroll-dividers`) is wired above
     * the scaffold; unwired, it does not show. `always` shows it without the
     * wiring; `none` suppresses that scroll divider. A sunken active work
     * surface still draws the separator unless `separator="hidden"`. The line
     * is the bar's own 1px top border, so no state moves the bar or a tab.
     */
    chromeDividers?: 'scroll' | 'always' | 'none';
    /**
     * `docked` (default) gives the tab bar its own band below the scenes.
     * `overlay` lays it over the active scene's bottom edge on the translucent
     * chrome material (opaque under reduced transparency, increased contrast,
     * or without `backdrop-filter`; `Canvas` in forced colors), so content
     * scrolls visibly beneath it, as under an iOS tab bar. `wireTabNavigator`
     * measures the live bar (bottom safe area included) and the scenes hand
     * its height to their content as the block-end `--kui-edge-inset-*`
     * context, so a plain scene, a sole `Pane`, or a `NavStack` (and its own
     * bottom toolbar, which then sits above the bar) rests its last item clear
     * of it. Until then it stays docked. Unselected tab labels lift halfway
     * toward the normal text color to keep AA over the content beneath.
     */
    barPresentation?: TabNavigatorBarPresentation;
    /**
     * With `barPresentation="clear"`, `material` fades the chrome material in
     * behind the bar while the active scene continues beneath it (default
     * `none`).
     */
    scrollEdge?: ScrollEdge;
    /**
     * The scroll distance, in CSS pixels, over which the scroll edge fades in
     * (default 60).
     */
    scrollEdgeDistance?: number;
    /**
     * Paint the navigator, and its docked tab bar, in an app-chosen color (a
     * `@kerfjs/ui/css-values` color builder) instead of the surface. A tab's own
     * `background` paints its scene. Forced colors paint `Canvas`.
     */
    background?: CssColor;
    /**
     * A scoped tint (`{ color, scheme }`) for the navigator, its bar, and every scene: its surfaces and every
     * descendant re-derive their surface and text tokens from the app's color
     * in the declared scheme, with lightness clamped to keep text at WCAG AA.
     */
    tint?: SurfaceTint;
    /**
     * Scope this surface and its subtree to the light or dark palette, whatever
     * the page's scheme (a light card on a dark page). A `tint` already sets
     * its scheme; pass `scheme` alone for the plain palette, or with a tint
     * only when they agree.
     */
    scheme?: SurfaceTintScheme;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A mobile-first, iOS-like bottom tab navigator: a bottom tab bar that switches
 * between major sections, each tab keeping its own content (usually a `NavStack`)
 * mounted so its stack and scroll survive a switch. Controlled — the app owns
 * `active`; wire selection with `@kerfjs/ui/wire-tab-navigator`'s `wireTabNavigator`.
 * On larger classes, promote the tabs to a `Workbench` rail or sidebar instead of
 * a bottom bar. See `docs/23-app-layouts.md` §3.4.
 */
declare function TabNavigator<Id extends string>({ id, label, tabs, active, separator, chromeDividers, barPresentation, scrollEdge, scrollEdgeDistance, background, tint, scheme, className, slot, rootAttributes, }: TabNavigatorProps<Id>): SafeHtml;

export { TabNavigator, type TabNavigatorBarPresentation, type TabNavigatorProps, type TabNavigatorTab };
```

## `@kerfjs/ui/wire-tab-navigator`

```ts
interface WireTabNavigatorOptions {
    /** Invoked with the selected tab id when a bottom-bar tab is activated. */
    onSelect: (tabId: string) => void;
}
/**
 * Wire a `TabNavigator`'s bottom tab bar: clicking a tab calls `onSelect` with its
 * id (the app then updates its controlled `active`). With
 * `barPresentation="overlay"` it also measures the live bar and lays it over
 * the scenes (see `TabNavigatorProps.barPresentation`). Returns a disposer.
 */
declare function wireTabNavigator(root: Element, options: WireTabNavigatorOptions): () => void;

export { type WireTabNavigatorOptions, wireTabNavigator };
```

## `@kerfjs/ui/resizable-region`

```ts
import { SafeHtml } from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength } from './css-values.js';

type ResizableRegionAxis = 'horizontal' | 'vertical';
type ResizableRegionEdge = 'start' | 'end';
type ResizableRegionSeparator = 'auto' | 'hidden';
type ResizableRegionCollapseMotion = 'none' | 'slide' | 'fade-slide';
type ResizableRegionContentOverflow = 'clip' | 'auto' | 'visible';
type ResizableRegionPresentation = 'inline' | 'overlay' | 'hidden';
type ResizableRegionRestorePosition = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';
type ResizableRegionResponsiveFillAt = 'compact' | 'narrow';
interface ResizableRegionProps {
    id: string;
    label: string;
    size: number;
    min: number;
    max: number;
    axis?: ResizableRegionAxis;
    edge?: ResizableRegionEdge;
    /** Snap the track to zero. The region renders `inert` and `aria-hidden`
     * while collapsed, so neither Tab nor assistive technology reaches it or
     * lands on an empty landmark; `restoreControl` renders outside the region. */
    collapsed?: boolean;
    transitioning?: boolean;
    /** Whether the separator line is painted. The resize hit target remains available. */
    separator?: ResizableRegionSeparator;
    /** Keep the track change instant while optionally sliding the fixed-size content. */
    collapseMotion?: ResizableRegionCollapseMotion;
    /** Use `visible` while an anchored popup must escape the content box; it raises the region to the popup layer. */
    contentOverflow?: ResizableRegionContentOverflow;
    /** Inline layout, an edge overlay, or a responsive replacement that removes the region. */
    presentation?: ResizableRegionPresentation;
    /** Always-available control rendered while collapsed, outside the clipped region. */
    restoreControl?: SafeHtml;
    /** Safe-area-aware corner of the region's container (not the viewport) for `restoreControl`. */
    restorePosition?: ResizableRegionRestorePosition;
    /** Position a restore control in its container corner or leave it in normal flow. */
    restorePlacement?: 'corner' | 'inline';
    /** Corner distance before the container's safe-area inset. */
    restoreInset?: CssLength;
    /** Fill the available inline track and hide the separator below a container breakpoint. */
    responsiveFillAt?: ResizableRegionResponsiveFillAt;
    /** Decorative dormant content for the separator handle. Must not contain interactive descendants. */
    handleIcon?: SafeHtml;
    children: KerfUiContent;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
declare const clampRegionSize: (size: number, min: number, max: number) => number;
declare const resizeRegionFromPointer: (startSize: number, delta: number, edge: ResizableRegionEdge) => number;
declare function ResizableRegion({ id, label, size, min, max, axis, edge, collapsed, transitioning, separator, collapseMotion, contentOverflow, presentation, restoreControl, restorePosition, restorePlacement, restoreInset, responsiveFillAt, handleIcon, children, rootAttributes, }: ResizableRegionProps): SafeHtml;

export { ResizableRegion, type ResizableRegionAxis, type ResizableRegionCollapseMotion, type ResizableRegionContentOverflow, type ResizableRegionEdge, type ResizableRegionPresentation, type ResizableRegionProps, type ResizableRegionResponsiveFillAt, type ResizableRegionRestorePosition, type ResizableRegionSeparator, clampRegionSize, resizeRegionFromPointer };
```

## `@kerfjs/ui/wire-resizable-regions`

```ts
interface ResizeCommit {
    id: string;
    size: number;
    source: 'keyboard' | 'pointer';
}
interface WireResizableRegionsOptions {
    step?: number;
    largeStep?: number;
    onPreview?: (change: ResizeCommit) => void;
    onCommit: (change: ResizeCommit) => void;
}

/** Wire pointer and separator-keyboard behavior for every ResizableRegion below root. */
declare function wireResizableRegions(root: HTMLElement, options: WireResizableRegionsOptions): () => void;

export { type ResizeCommit, type WireResizableRegionsOptions, wireResizableRegions };
```

## `@kerfjs/ui/device-class`

```ts
import { ReadonlySignal } from 'kerfjs';

/**
 * Reactive device-class detection for `@kerfjs/ui` (see `docs/23-app-layouts.md`
 * §2). `deviceClass()` returns a `ReadonlySignal<DeviceClass>` describing the
 * current viewport as a size bucket × orientation × viewport-segment count, so a
 * layout can pick its presentation reactively instead of hand-wiring `matchMedia`.
 *
 * One shared viewport source backs every reader; the pure `classifyViewport`
 * core is DOM-free and directly unit-tested.
 */
type DeviceSize = 'xs-mobile' | 'mobile' | 'tablet' | 'desktop' | 'xl-desktop';
type DeviceOrientation = 'portrait' | 'landscape';
/** Minimum widths (px) at which each larger bucket begins. `xs-mobile` is 0. */
interface DeviceBreakpoints {
    mobile: number;
    tablet: number;
    desktop: number;
    'xl-desktop': number;
}
interface DeviceClass {
    size: DeviceSize;
    orientation: DeviceOrientation;
    /** Horizontal viewport segments (foldables / dual-screen); 1 on ordinary devices. */
    segments: number;
    /** Vertical viewport segments; 1 on ordinary devices. */
    verticalSegments: number;
    /** Small phones — `xs-mobile` or `mobile`. */
    handset: boolean;
    /** "One pane at a time" — a handset or a portrait tablet. */
    compact: boolean;
    /** True when the current size is `size` or larger, e.g. `atLeast('tablet')`. */
    atLeast(size: DeviceSize): boolean;
}
/** A raw viewport snapshot, before breakpoints are applied. */
interface Viewport {
    width: number;
    height: number;
    segments: number;
    verticalSegments: number;
}
interface DeviceClassOptions {
    /** Override any of the default bucket thresholds. */
    breakpoints?: Partial<DeviceBreakpoints>;
    /** The viewport assumed when there is no DOM (SSR). Defaults to 1024×768, one segment. */
    ssr?: Partial<Viewport>;
}
declare const DEFAULT_BREAKPOINTS: DeviceBreakpoints;
/**
 * Classify a raw viewport into a {@link DeviceClass}. Pure and DOM-free — the
 * single source of truth for the bucketing rules.
 */
declare function classifyViewport(width: number, orientation: DeviceOrientation, segments?: number, verticalSegments?: number, breakpoints?: DeviceBreakpoints): DeviceClass;
/**
 * A reactive signal of the current {@link DeviceClass}. Reading it inside an
 * `effect`/`computed` re-runs when the viewport crosses a breakpoint, rotates,
 * or changes its segment count. Without a DOM it resolves to `options.ssr`
 * (default 1024×768, landscape, one segment).
 */
declare function deviceClass(options?: DeviceClassOptions): ReadonlySignal<DeviceClass>;

export { DEFAULT_BREAKPOINTS, type DeviceBreakpoints, type DeviceClass, type DeviceClassOptions, type DeviceOrientation, type DeviceSize, type Viewport, classifyViewport, deviceClass };
```

## `@kerfjs/ui/catalog`

```ts
import * as kerfjs from 'kerfjs';
import { SafeHtml } from 'kerfjs';
import { d as CatalogProps } from './types-PGGOsJug.js';
export { c as CatalogBackgroundStyle, e as CatalogBrand, a as CatalogEntry, f as CatalogRelated, C as CatalogResource, b as CatalogSecondaryGroup, g as CatalogSection, h as CatalogSettingsConfig, i as CatalogStageRootAttributes, j as CatalogTagFilter, k as CatalogUxReview } from './types-PGGOsJug.js';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
export { C as CatalogPackage, a as CatalogPackageEntry, b as CatalogPreview, c as CatalogReference, d as ComposedCatalog, e as catalogEntryId, f as composeCatalog } from './compose-Qkitwg3x.js';
import './toolbar.js';
import './extension-attributes-CnqvBmj3.js';
import './sides-BPSWde0A.js';
import './pane.js';
import './scroll-clearance-BikHljTc.js';
import './anchor-name-BZ1rpxaw.js';
import './css-values.js';
import './surface-tint-DQgYCaP9.js';
import './workbench.js';
import './nav-stack-IKSMxo2A.js';
import './list.js';
import './flex-alignment-4ms8ZbV8.js';
import './panel-toolbar-CEcHHDkn.js';
import './lucide-icon.js';
import 'lucide';
import './toolbar-text.js';
import './bound-text-APboV7wZ.js';
import './resizable-region.js';

/**
 * Controlled, stateless component-catalog shell: a `Workbench` whose left rail
 * is the catalog navigation and whose work area is the active entry — its
 * toolbar, description, preview stage, and resource footer. The sidebar's
 * standard toggle moves into the entry toolbar while it is collapsed, and on
 * a small screen the sidebar overlays the stage like any Workbench rail.
 * An entry's `settings` render in a right-rail settings pane beside the stage,
 * with the same toggle relocation and small-screen overlay.
 */
declare function Catalog({ id, brand, sections, active, content, collapsed, theme, increasedContrast, reducedMotion, backgroundControl, headerActions, settings, settingsCollapsed, settingsPanel, uxReview, secondarySections, sidebarFooter, status, backgroundStyle, stageRootAttributes, selectAction, toggleSidebarAction, toggleThemeAction, toggleContrastAction, toggleMotionAction, selectBackgroundAction, toggleSecondaryAction, toggleSecondaryFilterAction, toggleSettingsAction, headerPlacement, footerPlacement, sidebar, mainToolbar, footerToolbar, className, slot, }: CatalogProps): kerfjs.SafeHtml;

/** How a specimen aligns its visible edge with its `ListHeader` label. */
type CatalogExampleAlign = 'glyph' | 'inline-control' | 'text-trigger' | 'none';
interface CatalogExampleViewport {
    layout?: 'grid' | 'flex' | 'flex-column';
    /** Specimen width. `sidebar` (272px, capped at the stage) shows a sidebar
     *  pane's content at a production rail's width. */
    width?: 'full' | 'sidebar' | 'compact' | 'medium' | 'wide' | 'text' | 'control';
    /** Fixed specimen height; `app` frames an application-sized recipe or layout.
     *  A fixed height is definite, so a child that fills with `height: 100%`
     *  (a horizontal `ResizableRegion`, say) spans the whole frame. */
    height?: 'short' | 'reduced' | 'medium' | 'tall' | 'app';
    /** A minimum the frame may grow past. It is not a definite height: a child
     *  sized with `height: 100%` falls back to its content height, so use
     *  `height` when the specimen must fill the frame. `app` (592px) is the
     *  application frame's height as a floor, for a stage that hosts a
     *  frame-anchored top-layer specimen above in-flow content. */
    minHeight?: 'short' | 'medium' | 'app';
    /** Names the frame as a CSS anchor (`anchor-name`), so a top-layer
     *  specimen whose own CSS sets `position-anchor` to this dashed-ident
     *  positions against the frame as it would against its production anchor.
     *  Anchor names are document-wide: give each frame on a page its own. */
    anchorName?: `--${string}`;
    /** Caps each in-flow child at a centered-or-start content column:
     *  `compact` (440px), `medium` (640px), or `wide` (864px), each capped at
     *  the frame. `[popover]` children keep their own geometry. Applies to
     *  block, `grid`, and `flex-column` flows. */
    contentWidth?: 'compact' | 'medium' | 'wide';
    /** Where a `contentWidth` column sits in the frame; default `start`. */
    contentAlign?: 'start' | 'center';
    frame?: 'solid' | 'dashed';
    surface?: 'default' | 'lowered';
    overflow?: 'hidden' | 'auto-x';
    responsive?: 'roomy-only';
    shadow?: boolean;
    /** Public component custom properties applied to the specimen viewport. */
    tokens?: Readonly<Record<`--${string}`, string>>;
}
type CatalogExampleRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-catalog-example'?: never;
    'data-catalog-example-stack'?: never;
    'data-catalog-example-label'?: never;
    'data-catalog-example-note'?: never;
    'data-align'?: never;
}>;
interface CatalogExampleProps {
    label?: string;
    note?: SafeHtml | string;
    align?: CatalogExampleAlign;
    /** Optional catalog-owned constraints for demonstrating layout components. */
    viewport?: CatalogExampleViewport;
    /** Replacement guidance shown when a roomy-only viewport is hidden. */
    compactFallback?: SafeHtml | string;
    rootAttributes?: CatalogExampleRootAttributes;
    className?: string;
    children?: KerfUiContent;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A labeled catalog specimen with optional explanatory text and alignment. A
 * supplied `label` also names the rendered `section`, so each specimen is an
 * addressable region; an unlabeled example stays an ordinary grouping.
 */
declare function CatalogExample({ label, note, align, viewport, compactFallback, rootAttributes, className, children, slot, }: CatalogExampleProps): SafeHtml;

type CatalogExampleStackRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-catalog-example'?: never;
    'data-catalog-example-stack'?: never;
    'data-catalog-example-label'?: never;
    'data-catalog-example-note'?: never;
    'data-align'?: never;
    'data-width'?: never;
}>;
/**
 * How wide a stack may grow: `reading` (default) caps it at a 736px reading
 * measure for component specimens; `full` lets it span the stage for
 * application-width compositions such as boards, app shells, drawers, and
 * split views.
 */
type CatalogExampleStackWidth = 'reading' | 'full';
interface CatalogExampleStackProps {
    label?: string;
    /** Maximum width of the stack (default `reading`). */
    width?: CatalogExampleStackWidth;
    rootAttributes?: CatalogExampleStackRootAttributes;
    className?: string;
    children?: KerfUiContent;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/** A vertically stacked group of catalog examples. */
declare function CatalogExampleStack({ label, width, rootAttributes, className, children, slot, }: CatalogExampleStackProps): kerfjs.SafeHtml;

/**
 * Browser helpers for UX Review region captures from a catalog. The local
 * project directory comes from `uxReviewPlugin` (`@kerfjs/ui/vite-ux-review`),
 * which serves it to the catalog page on a Vite dev or preview server; static
 * hosting has no such endpoint, so a catalog there shows no capture link.
 */
/** Where `uxReviewPlugin` serves `{ projectDirectory }`, relative to the catalog page. */
declare const UX_REVIEW_PROJECT_PATH = "__ux-review/project.json";
/** What a UX Review region capture is preset with. */
interface UxReviewCapture {
    /** The absolute project directory UX Review files the review under. */
    projectDirectory: string;
    /** The review title. */
    title: string;
    /** Review context: what was selected and where. */
    context: string;
}
/** A `uxreview://capture` link that starts a region screenshot for a project. */
declare function uxReviewCaptureUrl({ projectDirectory, title, context, }: UxReviewCapture): string;
/**
 * Ask the server that served `pageUrl` for its UX Review project directory.
 * Resolves `null` when there is none (static hosting, a server without the
 * plugin, a malformed answer, or a network failure); never rejects.
 */
declare function loadUxReviewProject(pageUrl: string | URL, fetchImpl?: typeof globalThis.fetch): Promise<string | null>;

export { Catalog, CatalogExample, type CatalogExampleAlign, type CatalogExampleProps, CatalogExampleStack, type CatalogExampleStackProps, type CatalogExampleStackWidth, type CatalogExampleViewport, CatalogProps, UX_REVIEW_PROJECT_PATH, type UxReviewCapture, loadUxReviewProject, uxReviewCaptureUrl };
```

## `@kerfjs/ui/catalog-library`

```ts
import { C as CatalogPackage } from './compose-Qkitwg3x.js';
import './semantic-content-BbzjvSu9.js';
import 'kerfjs';
import './types-PGGOsJug.js';
import './toolbar.js';
import './extension-attributes-CnqvBmj3.js';
import './sides-BPSWde0A.js';
import './pane.js';
import './scroll-clearance-BikHljTc.js';
import './anchor-name-BZ1rpxaw.js';
import './css-values.js';
import './surface-tint-DQgYCaP9.js';
import './workbench.js';
import './nav-stack-IKSMxo2A.js';
import './list.js';
import './flex-alignment-4ms8ZbV8.js';
import './panel-toolbar-CEcHHDkn.js';
import './lucide-icon.js';
import 'lucide';
import './toolbar-text.js';
import './bound-text-APboV7wZ.js';
import './resizable-region.js';

/** The shipped Kerf UI catalog, including its curated Web Awesome integration catalog. */
declare const kerfCatalogPackage: CatalogPackage;

export { kerfCatalogPackage };
```

## `@kerfjs/ui/catalog-resources`

```ts
import { C as CatalogResource } from './types-PGGOsJug.js';
import './toolbar.js';
import 'kerfjs';
import './semantic-content-BbzjvSu9.js';
import './extension-attributes-CnqvBmj3.js';
import './sides-BPSWde0A.js';
import './pane.js';
import './scroll-clearance-BikHljTc.js';
import './anchor-name-BZ1rpxaw.js';
import './css-values.js';
import './surface-tint-DQgYCaP9.js';
import './workbench.js';
import './nav-stack-IKSMxo2A.js';
import './list.js';
import './flex-alignment-4ms8ZbV8.js';
import './panel-toolbar-CEcHHDkn.js';
import './lucide-icon.js';
import 'lucide';
import './toolbar-text.js';
import './bound-text-APboV7wZ.js';
import './resizable-region.js';

/**
 * Standard resource labels for a Kerf catalog detail footer. Keep these labels
 * stable across catalogs so people and AI-generated integrations see the same
 * choices in the same vocabulary.
 */
type CatalogResourceKind = 'demoSource' | 'componentSource' | 'designTemplate' | 'guidance' | 'integrationGuidance';
type CatalogGuidanceKind = 'guidance' | 'integrationGuidance';
interface CatalogResourceTarget {
    href: string;
    /** Optional monospace detail, normally the repository-relative source path. */
    detail?: string;
}
interface CatalogResourcesInput {
    /** Required source for the runnable demonstration. */
    demoSource: CatalogResourceTarget;
    /** Source for the production component; omit for recipes and integrations. */
    componentSource?: CatalogResourceTarget;
    /** Optional design-tool template associated with the component. */
    designTemplate?: CatalogResourceTarget;
    /** Required UI or integration guidance. */
    guidance: CatalogResourceTarget;
    /** Use `integrationGuidance` when the component implementation is upstream. */
    guidanceKind?: CatalogGuidanceKind;
}
/**
 * Build the standard catalog resource group in its canonical order: demo,
 * component, optional design template, then guidance.
 */
declare function catalogResources(input: CatalogResourcesInput): CatalogResource[];

export { type CatalogGuidanceKind, type CatalogResourceKind, type CatalogResourceTarget, type CatalogResourcesInput, catalogResources };
```

## `@kerfjs/ui/wire-catalog`

```ts
import { Signal } from 'kerfjs';
import { c as CatalogBackgroundStyle } from './types-PGGOsJug.js';
import './toolbar.js';
import './semantic-content-BbzjvSu9.js';
import './extension-attributes-CnqvBmj3.js';
import './sides-BPSWde0A.js';
import './pane.js';
import './scroll-clearance-BikHljTc.js';
import './anchor-name-BZ1rpxaw.js';
import './css-values.js';
import './surface-tint-DQgYCaP9.js';
import './workbench.js';
import './nav-stack-IKSMxo2A.js';
import './list.js';
import './flex-alignment-4ms8ZbV8.js';
import './panel-toolbar-CEcHHDkn.js';
import './lucide-icon.js';
import 'lucide';
import './toolbar-text.js';
import './bound-text-APboV7wZ.js';
import './resizable-region.js';

interface WireCatalogOptions {
    /** Invoked with the entry id when a sidebar item or a related-entry option is chosen. */
    onSelect: (id: string) => void;
    /** Invoked when the sidebar collapse/expand control is activated. */
    onToggleSidebar?: () => void;
    /** Invoked when the theme toggle is activated. */
    onToggleTheme?: () => void;
    /** Report a contrast-toggle press; the app updates its signal and applies the preference. */
    onToggleContrast?: () => void;
    /** Report a reduced-motion-toggle press; the app updates its signal and applies the preference. */
    onToggleMotion?: () => void;
    /** Report a preview background choice; the app updates `backgroundStyle`. */
    onSelectBackground?: (style: CatalogBackgroundStyle) => void;
    /**
     * Invoked when the settings pane toggle is activated. With
     * `settingsCollapsed`, `wireCatalog` has already flipped the signal.
     */
    onToggleSettings?: () => void;
    /** Invoked when the secondary (ecosystem) group's disclosure toggle is activated. */
    onToggleSecondary?: (groupId?: string) => void;
    /**
     * Invoked with the switch's new state when the secondary group's tag-filter
     * switch changes; the app updates `tagFilter.show`.
     */
    onToggleSecondaryFilter?: (show: boolean, groupId?: string) => void;
    /** When set, `?<urlParam>=<id>` is written on select via `history.replaceState`. */
    urlParam?: string;
    /**
     * Reveal the chosen sidebar row after selection. `true` uses desktop-safe
     * defaults; pass options to customize scroll alignment or the media guard.
     */
    revealSelection?: boolean | CatalogRevealOptions;
    selectAction?: string;
    toggleSidebarAction?: string;
    toggleThemeAction?: string;
    toggleContrastAction?: string;
    toggleMotionAction?: string;
    selectBackgroundAction?: string;
    toggleSecondaryAction?: string;
    toggleSecondaryFilterAction?: string;
    toggleSettingsAction?: string;
    /**
     * The sidebar's app-owned collapsed flag. With it, the catalog's Workbench
     * sidebar is wired like any Workbench rail: it becomes a transient overlay
     * on a small screen (collapsed as the breakpoint applies, closed on Escape
     * or a press outside, focus handed back), and choosing an entry from the
     * open overlay closes it.
     */
    collapsed?: Signal<boolean>;
    /**
     * The app-owned sidebar width signal for a Catalog rendered with
     * `sidebar={{ resizable: true, size: sidebarSize.value }}`. Each committed
     * drag or keyboard resize is written to it.
     */
    sidebarSize?: Signal<number>;
    /**
     * With `sidebarSize`, load and save the width under this storage key so the
     * catalog remembers the user's sidebar width.
     */
    sidebarStorageKey?: string;
    /**
     * The settings pane's app-owned collapsed flag, rendered as the Catalog's
     * `settingsCollapsed`. With it, `wireCatalog` owns the pane's toggle (each
     * press flips the signal) and wires the pane like any Workbench rail: a
     * transient overlay on a small screen (collapsed as the breakpoint applies,
     * closed on Escape or a press outside, focus handed back).
     */
    settingsCollapsed?: Signal<boolean>;
    /**
     * The app-owned settings pane width signal for a Catalog rendered with
     * `settingsPanel={{ resizable: true, size: settingsSize.value }}`. Each
     * committed drag or keyboard resize is written to it.
     */
    settingsSize?: Signal<number>;
    /**
     * With `settingsSize`, load and save the width under this storage key so
     * the catalog remembers the user's settings pane width.
     */
    settingsStorageKey?: string;
    /** The Catalog's `id`, when it is not the default `kui-catalog`. */
    id?: string;
    /**
     * Ask the page's server once for its UX Review project directory (served by
     * `uxReviewPlugin` from `@kerfjs/ui/vite-ux-review`) and report it, so the
     * app can render the Catalog with `uxReview`. Never called on static
     * hosting or a server without the plugin.
     */
    onUxReviewProject?: (projectDirectory: string) => void;
}
interface CatalogRevealOptions {
    /** Scroll alignment within the sidebar. Default `'nearest'`. */
    block?: ScrollLogicalPosition;
    /** Cross-axis alignment. Default `'nearest'`. */
    inline?: ScrollLogicalPosition;
    /** Scroll behavior. Default `'auto'`. */
    behavior?: ScrollBehavior;
    /**
     * Only reveal when this media query matches. Defaults to the Catalog's
     * desktop layout; pass `false` to reveal at every viewport size.
     */
    media?: string | false;
}
/**
 * Reveal one Catalog sidebar entry after the controlled render settles without
 * moving focus. Returns a cancellation function for rapid selection changes.
 */
declare function revealCatalogEntry(root: HTMLElement, id: string, { block, inline, behavior, media, }?: CatalogRevealOptions): () => void;
/**
 * Wire a {@link Catalog}'s interactions with one delegated listener set: sidebar
 * item selection (and the related-entry popup menu), the sidebar collapse toggle,
 * the settings pane toggle, and the theme toggle. The app owns the `active`/`collapsed`/`theme` signals and updates
 * them in the callbacks; optionally mirror the active id into the URL via `urlParam`.
 * It also wires the scroll dividers below root (`wireScrollDividers`), so the
 * catalog's panes and every example in it show their chrome dividers only
 * while scrolled. Returns a disposer.
 */
declare function wireCatalog(root: HTMLElement, { onSelect, onToggleSidebar, onToggleTheme, onToggleContrast, onToggleMotion, onSelectBackground, onToggleSecondary, onToggleSecondaryFilter, onToggleSettings, urlParam, revealSelection, selectAction, toggleSidebarAction, toggleThemeAction, toggleContrastAction, toggleMotionAction, selectBackgroundAction, toggleSecondaryAction, toggleSecondaryFilterAction, toggleSettingsAction, collapsed, sidebarSize, sidebarStorageKey, settingsCollapsed, settingsSize, settingsStorageKey, id: catalogId, onUxReviewProject, }: WireCatalogOptions): () => void;

export { type CatalogRevealOptions, type WireCatalogOptions, revealCatalogEntry, wireCatalog };
```

## `@kerfjs/ui/segmented-control`

```ts
import * as kerfjs from 'kerfjs';
import { B as BadgeValue } from './badge-text-Bji5rE_Z.js';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { S as SemanticTone } from './semantic-tone-CdW013KF.js';
import { BadgePalette } from './badge.js';
import './bound-text-APboV7wZ.js';
import './css-values.js';

type SegmentedControlAppearance = 'filled' | 'outlined' | 'toolbar';
type SegmentedControlShape = 'rounded' | 'pill';
type SegmentedControlSize = 'default' | 'compact' | /** @deprecated Use compact. */ 'small';
type SegmentedControlLayout = 'content' | 'equal';
interface SegmentedControlChoice<Value extends string = string> {
    value: Value;
    label: string;
    content?: KerfUiContent;
    title?: string;
    disabled?: boolean;
    /**
     * A count, short text, or `true` for a text-free dot over the choice's
     * top-trailing corner, such as how many workers are live. A count of 0 (or
     * less) and empty text show no badge, and a `placeholder` control shows
     * none. The badge is decorative (`aria-hidden`): put its meaning in `label`
     * and `title` yourself, for example "Workers View, 2 live". Since `label`
     * is also the visible text when `content` is omitted, give a badged choice
     * its own `content`, such as an icon.
     */
    badge?: BadgeValue;
    /** The badge's tone (default `danger`). */
    badgeTone?: SemanticTone;
    /** Paired fill and text colors for a count or text badge, overriding badgeTone. */
    badgePalette?: BadgePalette;
    /**
     * The largest count shown in full; a larger count shows as `{badgeMax}+`
     * (default 99, so 100 shows "99+"). Text badges are shown as given.
     */
    badgeMax?: number;
}
interface SegmentedControlProps<Value extends string = string> {
    id: string;
    label: string;
    value: NoInfer<Value>;
    choices: readonly SegmentedControlChoice<Value>[];
    action?: string;
    appearance?: SegmentedControlAppearance;
    shape?: SegmentedControlShape;
    size?: SegmentedControlSize;
    layout?: SegmentedControlLayout;
    className?: string;
    /** Render as a loading placeholder: every choice keeps its live label or icon, none is selected, and every segment is disabled. */
    placeholder?: boolean;
    /** Disable the whole control: every segment is disabled and dimmed, the selection stays visible, and the group reports `aria-disabled`. A choice's own `disabled` still disables just that segment. */
    disabled?: boolean;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
declare function SegmentedControl<Value extends string>({ id, label, value, choices, action, appearance, shape, size, layout, className, placeholder, disabled, slot, rootAttributes, }: SegmentedControlProps<Value>): kerfjs.SafeHtml;

export { SegmentedControl, type SegmentedControlAppearance, type SegmentedControlChoice, type SegmentedControlLayout, type SegmentedControlProps, type SegmentedControlShape, type SegmentedControlSize };
```

## `@kerfjs/ui/choice-chips`

```ts
import { SafeHtml } from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssColor, CssLength } from './css-values.js';

type ChoiceChipsSize = 'default' | 'compact';
/**
 * `chips` (default) are labeled pills; `icons` are square 36px icon-only
 * choices (an icon picker), each named by its hidden label, which is also
 * its hover title.
 */
type ChoiceChipsPresentation = 'chips' | 'icons';
/**
 * `wrap` (default) wraps chips onto more rows; `scroll` keeps them on one row
 * that scrolls horizontally inside the group, for a section or filter strip
 * that must never push the content below it down.
 */
type ChoiceChipsOverflow = 'wrap' | 'scroll';
/**
 * A leading color dot: a {@link CssColor} from `uiColor()`, `colorVar()`, or
 * `fillColor()`, or `'transparent'` for the no-color swatch (an outlined
 * dot struck through by a diagonal line).
 */
type ChoiceChipsSwatch = CssColor | 'transparent';
interface ChoiceChipsChoice<Value extends string = string> {
    value: Value;
    /** Visible label; it is also the radio's accessible name. */
    label: string;
    /** Leading color dot. Mutually exclusive with `icon`. */
    swatch?: ChoiceChipsSwatch;
    /** Decorative leading icon, normally an unsized LucideIcon. */
    icon?: SafeHtml;
    /** Supplementary tooltip; never the only place a choice is described. */
    title?: string;
    disabled?: boolean;
}
interface ChoiceChipsCommonProps<Value extends string> {
    /**
     * Form field name: the selected value (or, with `multiple`, every selected
     * value) submits under it.
     */
    name: string;
    choices: readonly ChoiceChipsChoice<Value>[];
    /**
     * Delegated `data-action`; listen for `change`. It sits on every native
     * input, or for `multiple: true` on the group, which `wireChoiceChips`
     * fires `change` on.
     */
    action?: string;
    size?: ChoiceChipsSize;
    presentation?: ChoiceChipsPresentation;
    /**
     * Cap the group's height; past it the group scrolls (a long icon grid).
     * Not with `overflow: 'scroll'`.
     */
    maxHeight?: CssLength;
    /**
     * `scroll` keeps the chips on one row that scrolls sideways inside the
     * group, with no visible scrollbar. `wireChoiceChips` keeps the checked
     * chip in view, and `wireScrollDividers` fades each edge with chips
     * scrolled past it.
     */
    overflow?: ChoiceChipsOverflow;
    /** Disable the whole group. */
    disabled?: boolean;
    /** Associate the inputs with a form outside their ancestor chain. */
    form?: string;
    id?: string;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/** One exclusive value (the default), backed by native radios. */
interface ChoiceChipsSingleProps<Value extends string = string> {
    multiple?: false;
    /** The selected value. Omit (or pass `undefined`) for no selection. */
    value?: NoInfer<Value>;
    /** Require a selection for native form validation. */
    required?: boolean;
}
/**
 * Any number of values, backed by native checkboxes: each pill is its own Tab
 * stop, a click or Space toggles it alone, and every checked value submits
 * under `name`.
 */
interface ChoiceChipsToggleProps<Value extends string = string> {
    multiple: 'toggle';
    /** The checked values. Omit (or pass `[]`) for none. */
    value?: readonly NoInfer<Value>[];
    /**
     * Native `required` on a checkbox demands that one box, so a toggle group
     * has no "at least one" requirement; validate the checked set in the app.
     */
    required?: never;
}
/**
 * Any number of values with the conventional desktop selection model, as an
 * ARIA multi-select listbox: a click selects one chip, Cmd (Apple) or Ctrl
 * (elsewhere) toggles one, and Shift extends a range. The group is one Tab
 * stop; arrows move the selection, Shift+arrows extend it, Cmd/Ctrl+arrows
 * move focus alone, Space toggles, and Cmd/Ctrl+A selects all. Hidden inputs
 * submit every selected value under `name`. Requires `wireChoiceChips`.
 */
interface ChoiceChipsMultipleProps<Value extends string = string> {
    multiple: true;
    /** The selected values. Omit (or pass `[]`) for none. */
    value?: readonly NoInfer<Value>[];
    /** Validate the selected set in the app; a listbox has no native `required`. */
    required?: never;
}
/** A group is named either by a string or by a visible heading's id. */
type ChoiceChipsNaming = {
    label: string;
    labelledBy?: never;
} | {
    labelledBy: string;
    label?: never;
};
type ChoiceChipsProps<Value extends string = string> = ChoiceChipsCommonProps<Value> & (ChoiceChipsSingleProps<Value> | ChoiceChipsToggleProps<Value> | ChoiceChipsMultipleProps<Value>) & ChoiceChipsNaming;
/** Which selection model a ChoiceChips group renders. */
type ChoiceChipsSelectionMode = 'single' | 'toggle' | 'multiple';
/**
 * A wrapping (or, with `overflow: 'scroll'`, one scrolling row of) set of
 * pill chips. By default it is an exclusive radio group:
 * one Tab stop, arrow-key selection, and a real form value. With
 * `multiple: 'toggle'` it is a checkbox group: each pill toggles on its own.
 * With `multiple: true` it is a multi-select listbox with modifier-key
 * selection (wire it with `wireChoiceChips`). Each choice may lead with a
 * color swatch (including a struck-through transparent swatch) or an icon.
 */
declare function ChoiceChips<Value extends string>(props: ChoiceChipsProps<Value>): SafeHtml;

export { ChoiceChips, type ChoiceChipsChoice, type ChoiceChipsMultipleProps, type ChoiceChipsNaming, type ChoiceChipsOverflow, type ChoiceChipsPresentation, type ChoiceChipsProps, type ChoiceChipsSelectionMode, type ChoiceChipsSingleProps, type ChoiceChipsSize, type ChoiceChipsSwatch, type ChoiceChipsToggleProps };
```

## `@kerfjs/ui/message-composer`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';

/**
 * Application `data-*` identity on the MessageComposer root, such as `data-key`;
 * the composer's own configuration attributes stay protected.
 */
type MessageComposerRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
interface MessageComposerProps {
    /** The message field's accessible name, in title style ("Message"). */
    label: string;
    /** Native textarea `name`: the form field the message submits under. */
    name: string;
    /**
     * The textarea id. With a `hint`, the hint takes `<id>-hint` and becomes
     * the field's accessible description.
     */
    id?: string;
    /** The field's text: a draft to restore, or `''` after sending. */
    value?: string;
    /** Sentence-style example of what to write ("Ask about this build"). */
    placeholder?: string;
    /**
     * Visible lines while the field is empty or short (default 1). The field
     * grows with its content from here.
     */
    minRows?: number;
    /**
     * Lines the field grows to before it scrolls (default 8). At least
     * `minRows`.
     */
    maxRows?: number;
    /**
     * Quiet, sentence-style supporting copy in the action row's leading zone,
     * after any `leading` controls.
     */
    hint?: string;
    /**
     * Controls at the start of the action row, such as an attach button or a
     * model `Select`, normally in a `ToolbarControlGroup`.
     */
    leading?: KerfUiContent;
    /** Trailing controls in the action row, normally one brand Send button. */
    trailing: KerfUiContent;
    /** Disable the field; the app disables its own actions. */
    disabled?: boolean;
    /**
     * Opt in to Enter-to-send: with `wireMessageComposers` running over an ancestor,
     * Enter (or Cmd/Ctrl+Enter) in the field activates the first trailing
     * action, Shift+Enter inserts a newline, and an Enter that commits an IME
     * composition or meets an empty message does not send. The field announces
     * the shortcut with `aria-keyshortcuts`.
     */
    submitOnEnter?: boolean;
    /**
     * Buffer typing: with `wireMessageComposers` running over an ancestor, the
     * field keeps what the person types and dispatches a bubbling `kui-commit`
     * event (`detail.value`) once typing pauses for this many milliseconds. It
     * commits at once when the message turns empty or non-empty (so a Send
     * button enables in step), on blur, before a send action runs, and on form
     * submit, never mid-composition. Native `input` events are unchanged.
     */
    commitDelay?: number;
    /** Safe `data-*` identity on the root. */
    rootAttributes?: MessageComposerRootAttributes;
    className?: string;
    /** Native named-slot assignment, such as a `wa-dialog`'s `footer`. */
    slot?: string;
}
/**
 * A chat or prompt composer: a raised frame whose border turns brand while
 * focus is within, holding a borderless message field that grows with its
 * content between `minRows` and `maxRows` lines, above a compact `Toolbar`
 * action row: optional `leading` controls and `hint`, then `trailing` actions. The app owns the value and sending;
 * `submitOnEnter` with `wireMessageComposers` adds Enter-to-send, and
 * `commitDelay` buffers typing behind `kui-commit` events.
 */
declare function MessageComposer({ label, name, id, value, placeholder, minRows, maxRows, hint, leading, trailing, disabled, submitOnEnter, commitDelay, rootAttributes, className, slot, }: MessageComposerProps): kerfjs.SafeHtml;

export { MessageComposer, type MessageComposerProps, type MessageComposerRootAttributes };
```

## `@kerfjs/ui/wire-message-composers`

```ts
type Root = HTMLElement | Document;
/** The `detail` of a `commitDelay` composer's `kui-commit` event: its text when it committed. */
interface MessageComposerCommitDetail {
    value: string;
}
/**
 * Send every pending `commitDelay` commit of a `MessageComposer` below root
 * now, as if typing had paused. Call it before reading the drafts the commits
 * feed (saving, switching conversations, a page hide).
 */
declare function flushMessageComposerCommits(root: Root): void;
/**
 * Enter-to-send for every `MessageComposer` rendered with `submitOnEnter` below
 * root. In its field, Enter (alone or with Cmd or Ctrl) activates the
 * composer's first trailing action, so a keyboard send runs the same
 * delegated handler as a click. Shift+Enter and Alt+Enter insert a newline.
 * Nothing is sent, and no newline is inserted, when the message is empty or
 * whitespace-only, the key is auto-repeating, or the first action is
 * disabled, loading (a busy `Button` reports `aria-busy`), or
 * `aria-disabled`. An Enter that commits an IME
 * composition (`isComposing`, keyCode 229, or between `compositionstart` and
 * `compositionend`) is left to the input method.
 *
 * A composer with `commitDelay` dispatches a bubbling `kui-commit` event
 * ({@link MessageComposerCommitDetail}) from its field once typing pauses for
 * that many milliseconds. It commits at once when the message turns empty or
 * non-empty, on blur, on a click in the composer outside the field (such as
 * Send), before Enter-to-send activates the send action, and on form submit,
 * never mid-composition. Dispose with the owning application; disposing
 * cancels pending commits below root.
 */
declare function wireMessageComposers(root: Root): () => void;

export { type MessageComposerCommitDetail, flushMessageComposerCommits, wireMessageComposers };
```

## `@kerfjs/ui/select`

```ts
import { SafeHtml } from 'kerfjs';
import { KerfCustomElement } from 'kerfjs/jsx-runtime';
import { B as BadgeValue } from './badge-text-Bji5rE_Z.js';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssForegroundColor, CssLength } from './css-values.js';
import { S as SemanticTone } from './semantic-tone-CdW013KF.js';
import { LucideNode } from './lucide-icon.js';
import 'lucide';

declare module 'kerfjs/jsx-runtime' {
    namespace JSX {
        interface IntrinsicElements {
            /** The Select root: a light-DOM form control defined by `select/register`. */
            'kui-select': KerfCustomElement & {
                class?: string;
                name?: string;
                value?: string;
                multiple?: boolean;
                disabled?: boolean;
                style?: string;
                slot?: string;
            };
        }
    }
}
interface SelectChoice<Value extends string = string> {
    value: Value;
    label: string;
    /** Accessible option name, including the visible label and any badge meaning. */
    ariaLabel?: string;
    icon?: LucideNode;
    iconName?: string;
    /**
     * Foreground color for the optional icon: a semantic foreground token such
     * as `uiColor('success-on-quiet')`, or an application-owned
     * `foregroundColorVar('--app-icon-color')`. Fill tokens such as
     * `uiColor('success-fill-quiet')` are pale background tints and do not
     * type-check.
     */
    color?: CssForegroundColor;
    /** Trailing visual count, short text, or dot. Describe its meaning in `ariaLabel` or `label`. */
    badge?: BadgeValue;
    /** The badge's tone. Defaults to `danger`. */
    badgeTone?: SemanticTone;
    /** The largest count shown in full before `badgeMax+`. Defaults to 99. */
    badgeMax?: number;
    /** A decorative leading glyph inside a text or count badge. */
    badgeIcon?: LucideNode;
    group?: string;
    /** Keep an unavailable choice visible but prevent selection. */
    disabled?: boolean;
    /** Optional explanation exposed as the disabled option's native tooltip. */
    disabledReason?: string;
    /**
     * Draw a divider between this choice and the previous choice in the same
     * list. A group boundary is already a separator, so the first choice of a
     * group (or of the whole menu) never draws a second one.
     */
    separatorBefore?: boolean;
}
type SelectAccessibleName = {
    label: string;
    ariaLabel?: string;
} | {
    label?: never;
    ariaLabel: string;
};
type SelectPresentation = 'form' | 'toolbar-borderless' | 'navigation' | 'inline' | 'title';
type SelectSize = 'default' | 'compact';
type SelectSelectedPresentation = 'label' | 'icon-only';
type SelectFocusRingOwner = 'select' | 'group';
type SelectTriggerWidth = 'fit-content' | 'max-content' | 'fill';
interface SelectBaseProps<Value extends string = string> {
    name: string;
    /** Independent control beside the visible label. */
    labelAccessory?: SafeHtml;
    choices: readonly SelectChoice<Value>[];
    className?: string;
    /** Empty-value hint text shown in the closed control. */
    placeholderText?: string;
    /** Supporting text shown below the control and announced as its description. */
    hint?: string;
    /** Validation message shown below the control and announced when it is invalid. */
    error?: string;
    /**
     * Quiet text at the bottom of the open popup, below the choices, announced
     * as the listbox's description: what the choices leave out, for instance.
     * Unlike `hint`, it needs no room below the trigger, so a toolbar Select
     * can carry one.
     */
    popupNote?: string;
    disabled?: boolean;
    /** Match menu width to the trigger; default menus grow to content within viewport gutters. */
    fitMenu?: boolean;
    /** Render as an unanimated loading skeleton: the label above a static, empty control box. */
    placeholder?: boolean;
    /** Form (default), borderless toolbar, intrinsic navigation, inline, or view-title chrome. */
    presentation?: SelectPresentation;
    size?: SelectSize;
    /** Closed trigger width; omit to keep the presentation's default. */
    triggerWidth?: SelectTriggerWidth;
    /**
     * The widest the closed trigger grows, under any presentation; its value
     * (or `renderSelected` content) ellipsizes inside it and the caret stays.
     */
    maxTriggerWidth?: CssLength;
    /** The narrowest the closed trigger gets. */
    minTriggerWidth?: CssLength;
    /** Show the disclosure caret (default `true`); set it `false` for a compact icon-only trigger. */
    caret?: boolean;
    /** Let an enclosing ToolbarControlGroup paint the composed focus ring. */
    focusRingOwner?: SelectFocusRingOwner;
    /** Keep the trigger's focus ring inside its box when an ancestor clips overflow. */
    focusRingInset?: boolean;
    /** Maximum closed-control label width in CSS pixels before ellipsis. */
    labelMaxWidth?: number;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/** One chosen value (the default). */
interface SelectSingleValueProps<Value extends string = string> {
    multiple?: false;
    value: NoInfer<Value>;
    renderSelected?: (choice: SelectChoice<Value>) => SafeHtml;
    /** Show only the selected choice icon while retaining the Select's accessible name. */
    selectedPresentation?: SelectSelectedPresentation;
    triggerIcon?: never;
    selectAllLabel?: never;
    clearLabel?: never;
}
/**
 * Any number of chosen values. The popup stays open while the person toggles
 * choices and closes on an outside press, Escape, or Tab; the closed control
 * summarizes the chosen labels in choice order.
 */
interface SelectMultipleLabelProps<Value extends string = string> {
    multiple: true;
    value: readonly NoInfer<Value>[];
    renderSelected?: never;
    selectedPresentation?: 'label';
    triggerIcon?: never;
    /** Opt in to a footer action that selects every enabled choice. */
    selectAllLabel?: string;
    /** Opt in to a footer action that clears the current selection. */
    clearLabel?: string;
}
/**
 * A multiple Select drawn as an icon-only toolbar trigger, such as a
 * "Filter by label" funnel. No single choice is selected, so the trigger shows
 * a fixed `triggerIcon` naming the menu's purpose; while any choice is chosen
 * a count badge sits beside it, and the trigger's accessible name ends with
 * the chosen labels in choice order.
 */
interface SelectMultipleIconProps<Value extends string = string> {
    multiple: true;
    value: readonly NoInfer<Value>[];
    renderSelected?: never;
    selectedPresentation: 'icon-only';
    /**
     * The trigger's fixed icon, typically a `LucideIcon` naming the menu's
     * purpose (a funnel for a filter), independent of the selection.
     */
    triggerIcon: KerfUiContent;
    /** Opt in to a footer action that selects every enabled choice. */
    selectAllLabel?: string;
    /** Opt in to a footer action that clears the current selection. */
    clearLabel?: string;
}
type SelectMultipleValueProps<Value extends string = string> = SelectMultipleLabelProps<Value> | SelectMultipleIconProps<Value>;
type SelectProps<Value extends string = string> = SelectBaseProps<Value> & SelectAccessibleName & (SelectSingleValueProps<Value> | SelectMultipleValueProps<Value>);
declare function Select<Value extends string>(props: SelectProps<Value>): SafeHtml;

export { Select, type SelectChoice, type SelectFocusRingOwner, type SelectMultipleIconProps, type SelectMultipleLabelProps, type SelectMultipleValueProps, type SelectPresentation, type SelectProps, type SelectSelectedPresentation, type SelectSingleValueProps, type SelectSize, type SelectTriggerWidth };
```

## `@kerfjs/ui/state-banner`

```ts
import { SafeHtml } from 'kerfjs';
import { B as BoundText } from './bound-text-APboV7wZ.js';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { S as Sides } from './sides-BPSWde0A.js';
import { S as SemanticTone } from './semantic-tone-CdW013KF.js';

/** @deprecated Use SemanticTone. */
type StateBannerTone = SemanticTone;
type StateBannerUrgency = 'status' | 'alert';
type StateBannerCopyLayout = 'inline' | 'stacked';
type StateBannerActionPlacement = 'trailing' | 'below';
type StateBannerPresentation = 'card' | 'strip';
/** Application `data-*` identity on the banner root; component markers stay protected. */
type StateBannerRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-tone'?: never;
    'data-copy-layout'?: never;
    'data-action-placement'?: never;
    'data-presentation'?: never;
    'data-placeholder'?: never;
}>;
interface StateBannerProps {
    /**
     * The banner's headline. A signal renders as a value hole, so ticking copy
     * ("No activity for 6m") updates in place without a host render.
     */
    title: BoundText;
    /** Supporting copy; a signal updates in place like `title`. */
    detail?: BoundText;
    /**
     * Optional compact status or count shown beside the title; a signal
     * updates in place like `title`.
     */
    badge?: BoundText;
    icon?: SafeHtml;
    /**
     * The banner's action: one or more controls, laid out as a wrapping,
     * end-aligned horizontal list. Use Kerf UI `Button`s (`size="compact"`,
     * `shape="pill"`); a neutral Button takes the banner's tone, while a brand,
     * success, or danger Button keeps its own. Other controls, such as a
     * `LoadingSpinner`, sit beside them.
     */
    action?: KerfUiContent;
    tone?: SemanticTone;
    urgency?: StateBannerUrgency;
    /** Keep the detail beside the title, or give it its own line. */
    copyLayout?: StateBannerCopyLayout;
    /**
     * `trailing` (the default) puts the action beside the copy while the copy
     * keeps its minimum readable width, and otherwise wraps it onto its own
     * end-aligned trailing row, at any viewport or container width. `below`
     * always gives the action that separate trailing row.
     */
    actionPlacement?: StateBannerActionPlacement;
    /**
     * `card` (the default) is an inset, rounded, fully bordered banner beside
     * the affected work. `strip` is a full-width band at a layout edge, such as
     * above a workspace: square corners, no inline margin, inline padding on the
     * shared content-text column, and only the tone-colored `dividerSides` edges.
     */
    presentation?: StateBannerPresentation;
    /**
     * Physical tone-colored divider edges of a `strip`, in canonical
     * top/right/bottom/left order. Defaults to the bottom edge; `''` draws none.
     * A `card` keeps its full border and ignores this.
     */
    dividerSides?: Sides;
    className?: string;
    /** Safe `data-*` identity, such as `data-key` for conditional siblings. */
    rootAttributes?: StateBannerRootAttributes;
    /** Render the title, badge, and detail as unanimated loading skeletons, keeping the icon and tone. The detail line appears only when `detail` is set, as in the live banner. */
    placeholder?: boolean;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
declare function StateBanner({ title, detail, badge, icon, action, tone, urgency, copyLayout, actionPlacement, presentation, dividerSides, className, rootAttributes, placeholder, slot, }: StateBannerProps): SafeHtml;

export { BoundText, SemanticTone, StateBanner, type StateBannerActionPlacement, type StateBannerCopyLayout, type StateBannerPresentation, type StateBannerProps, type StateBannerRootAttributes, type StateBannerTone, type StateBannerUrgency };
```

## `@kerfjs/ui/empty-state`

```ts
import { SafeHtml } from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

interface EmptyStateProps {
    title: string;
    detail?: string;
    icon?: SafeHtml;
    action?: KerfUiContent;
    /** Start-aligned secondary content, such as diagnostic Disclosure details. */
    secondaryContent?: KerfUiContent;
    busy?: boolean;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
declare function EmptyState({ title, detail, icon, action, secondaryContent, busy, className, slot, rootAttributes, }: EmptyStateProps): SafeHtml;

export { EmptyState, type EmptyStateProps };
```

## `@kerfjs/ui/loading-spinner`

```ts
import * as kerfjs from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssForegroundColor } from './css-values.js';
import { LucideIconSize } from './lucide-icon.js';
import 'lucide';

type LoadingSpinnerSize = LucideIconSize;
interface LoadingSpinnerProps {
    className?: string;
    /** Foreground color; omit to inherit the surrounding text color. */
    color?: CssForegroundColor;
    label?: string;
    /** Named icon scale or positive pixel size, converted to rem. Omit for 1em. */
    size?: LoadingSpinnerSize;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/** Stable viewBox-centered progress ring based on svg-spinners' MIT-licensed 180-ring. */
declare function LoadingSpinner({ className, color, label, size, slot, rootAttributes, }: LoadingSpinnerProps): kerfjs.SafeHtml;

export { LoadingSpinner, type LoadingSpinnerProps, type LoadingSpinnerSize };
```

## `@kerfjs/ui/skeleton`

```ts
import * as kerfjs from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssSize, CssLength } from './css-values.js';

interface SkeletonProps {
    /** Typed width or intrinsic sizing keyword. Defaults to filling its slot. */
    width?: CssSize;
    /** Typed height or intrinsic sizing keyword. Defaults to a single text line. */
    height?: CssSize;
    /** Typed corner-radius override. Defaults to the small radius token. */
    radius?: CssLength;
    /** Render this many stacked lines (the last one shorter), for multi-line text. */
    lines?: number;
    /** Lay the block out as `display: block` instead of the default
     *  `inline-block`, so it takes no text line of its own: no baseline gap
     *  below it, and it centers like an icon in a slot. Defaults to `false`. */
    block?: boolean;
    /** Accessible label. Omit to keep the block decorative (`aria-hidden`). */
    label?: string;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A subtle, deliberately **unanimated** loading placeholder block. Use it for a
 * value slot whose content is not yet known, on its own or via a component's
 * `placeholder` prop. Decorative by default (`aria-hidden`); pass `label` to
 * announce it. Sizes to its slot unless `width`/`height` are given.
 */
declare function Skeleton({ width, height, radius, lines, block, label, className, slot, rootAttributes, }: SkeletonProps): kerfjs.SafeHtml;

export { Skeleton, type SkeletonProps };
```

## `@kerfjs/ui/sunken-panel`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssFlexKeyword, CssFlex } from './css-values.js';

/**
 * Generate the sunken texture once for a document. Sunken surfaces call this
 * as they render; it is idempotent, and on a server (no document) or without
 * a 2D canvas it does nothing, leaving the flat lowered surface.
 */
declare function ensureSunkenTexture(doc?: Document | undefined): void;

type SunkenPanelShape = 'rounded' | 'square';
type SunkenPanelSelection = 'none' | 'all' | 'some';
interface SunkenPanelProps {
    children?: KerfUiContent;
    /** Optional accessible landmark name for a distinct application region. */
    ariaLabel?: string;
    /** Id of the text describing the panel, such as a group selection count. */
    describedBy?: string;
    /** Corner shape: a rounded rectangle (default) or square corners. */
    shape?: SunkenPanelShape;
    /** Grow or shrink within a flex parent, using Grid's typed flex contract. */
    flex?: boolean | CssFlexKeyword | CssFlex;
    /** Fill a parent with a definite height; use flex inside a flex layout. */
    fill?: boolean;
    /** Opt into keyboard (`0`) or programmatic (`-1`) focus on the panel. */
    tabIndex?: 0 | -1;
    /** Keep the standard focus outline visible, such as for a drop target. */
    outlined?: boolean;
    /** Group selection paint. The app owns the selection and accessible summary. */
    selection?: SunkenPanelSelection;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A lowered application surface with one compact inset and a vertical content
 * stack. The panel owns its background and padding; children own their own
 * borders and internal geometry.
 */
declare function SunkenPanel({ children, ariaLabel, describedBy, shape, flex, fill, tabIndex, outlined, selection, className, slot, rootAttributes, }: SunkenPanelProps): kerfjs.SafeHtml;

export { SunkenPanel, type SunkenPanelProps, type SunkenPanelSelection, type SunkenPanelShape, ensureSunkenTexture };
```

## `@kerfjs/ui/search-field`

```ts
export { S as SearchField, a as SearchFieldEditorAttributes, d as SearchFieldProps, j as SearchFieldToken, k as SearchFieldTrailingAction, l as SearchFieldTrailingActionAttributes, m as SearchFieldValue, p as placeSearchFieldCaret, r as readSearchField } from './search-field-DMb9lWoQ.js';
import 'kerfjs';
import './semantic-content-BbzjvSu9.js';
import './extension-attributes-CnqvBmj3.js';
```

## `@kerfjs/ui/wire-search-fields`

```ts
import { Signal } from 'kerfjs';
import { b as SearchFieldModel } from './search-field-DMb9lWoQ.js';
import './semantic-content-BbzjvSu9.js';
import './extension-attributes-CnqvBmj3.js';

interface SearchFieldSubmit {
    id: string;
    editor: HTMLElement;
}
/**
 * Reported to {@link WireSearchFieldsOptions.onEdit} on every editor input, or
 * with `editDelay` once per typing pause (carrying that burst's last input).
 */
interface SearchFieldEdit extends SearchFieldSubmit {
    /**
     * The `InputEvent` that mutated the editor — read `event.inputType` / `event.data`
     * to gate commit behavior (e.g. only parse a chip on whitespace-terminated input)
     * without keeping a separate `input` listener.
     */
    event: InputEvent;
}
/** Reported when adjacent-token keyboard deletion asks the app to drop a chip. */
interface SearchFieldTokenRemoval {
    id: string;
    /** The `data-token-value` of the token the app should remove from its state. */
    value: string;
    editor: HTMLElement;
    /** `'backward'` = the token before the caret (Backspace); `'forward'` = after (Delete). */
    direction: 'backward' | 'forward';
}
/**
 * Opt-in keyboard behavior for the atomic token chips. Off unless `keyboard` is
 * set; each piece defaults on once opted in. The helper never mutates app state:
 * a removal is reported through {@link SearchFieldKeyboardOptions.onRemoveToken}
 * for the caller to apply, while caret movement past a chip is a pure ephemeral
 * mechanic the helper performs itself.
 */
interface SearchFieldKeyboardBaseOptions {
    /**
     * From a collapsed caret with no selection, Backspace removes the token
     * immediately before it and Delete the token immediately after — reported via
     * `onRemoveToken` — instead of deleting a character. Default: true.
     */
    /**
     * ArrowRight moves the caret past a trailing atomic token so text typed next
     * lands after the chip. Default: true.
     */
    moveCaretPastToken?: boolean;
}
type SearchFieldKeyboardOptions = SearchFieldKeyboardBaseOptions & ({
    removeAdjacentToken?: true;
    /** Apply the reported removal to your controlled state, then re-render. */
    onRemoveToken: (removal: SearchFieldTokenRemoval) => void;
} | {
    removeAdjacentToken: false;
    onRemoveToken?: never;
});
/**
 * Managed collapsible behavior for the iconic SearchField. Every piece is on
 * by default; disable a specific one to own it in the app. Provide `signals` to
 * drive app-owned `expanded` signals per field id instead of helper-created ones.
 */
interface SearchFieldCollapsibleOptions {
    /** Expand the field and focus its editor when the iconic trigger is activated. Default: true. */
    expandOnActivate?: boolean;
    /** Collapse the field when focus leaves it while it is empty. Default: true. */
    collapseOnEmptyBlur?: boolean;
    /** Collapse an empty field on Escape and restore focus to its trigger. Default: true. */
    collapseOnEscape?: boolean;
    /** Focus the editor on expand/controlled clear and the trigger on Escape-collapse. Default: true. */
    manageFocus?: boolean;
    /**
     * Keep an empty field expanded when focus moves to a caller-owned surface
     * rendered outside the field — a suggestions dropdown, date picker, or help
     * popover shown beside it. Return true for any focus target that must NOT
     * trigger collapse-on-empty-blur. An element carrying `data-search-field-keep-open`
     * (or any node inside one) is always exempt, so this predicate is only needed
     * for surfaces you cannot mark declaratively.
     */
    keepOpenOn?: (target: Node | null) => boolean;
    /** App-owned `expanded` signals keyed by field id; adopted instead of helper-created. */
    signals?: Readonly<Record<string, Signal<boolean>>>;
}
interface WireSearchFieldsOptions {
    /** Optional automatic grammar/suggestion models, keyed by SearchField id. */
    models?: Readonly<Record<string, SearchFieldModel>>;
    onSubmit?: (submission: SearchFieldSubmit) => void;
    /** Fired on every editor `input`, after the browser mutates it, so a caller can drop its own `input` listener. */
    onEdit?: (edit: SearchFieldEdit) => void;
    /**
     * Coalesce `onEdit`: call it once typing pauses for this many milliseconds,
     * with the burst's last input, instead of on every keystroke. An edit that
     * removes a token still reports at once, and a pending edit reports before
     * Enter submits, before a token is removed, on blur, on a click in the field
     * outside its editor (such as its clear button), and on
     * `flushSearchFieldEdits(root)`. A `models` grammar still turns typed text
     * into chips on every keystroke; only the application's callback waits.
     */
    editDelay?: number;
    /** Managed collapsible transient behavior. `true`/omitted = on with defaults; `false` = fully off. */
    collapsible?: boolean | SearchFieldCollapsibleOptions;
    /** Opt-in atomic-chip keyboard behavior (off by default). */
    keyboard?: false | SearchFieldKeyboardOptions;
}
/**
 * The value returned from {@link wireSearchFields}: call it (or `dispose()`) to
 * tear down. When collapsible behavior is managed, it also exposes the transient
 * `expanded` state per field id so the app can read it in render, hand in its own
 * signal, or drive it imperatively.
 */
interface SearchFieldsHandle {
    (): void;
    dispose(): void;
    /** The managed `expanded` signal for a field id (adopted or helper-created); undefined when unmanaged. */
    expanded(id: string): Signal<boolean> | undefined;
    /** Expand the field (and, when focus is managed, focus its editor). */
    open(id: string): void;
    /** Collapse the field (and, when focus is managed, restore focus to its trigger). */
    close(id: string): void;
}
/**
 * Report every pending `editDelay` edit of a SearchField below root now, as
 * if typing had paused. Call it before reading state the edits feed.
 */
declare function flushSearchFieldEdits(root: HTMLElement | Document): void;
/**
 * Wire every SearchField under `root`: submit on Enter, preserve the caret across
 * controlled token deletion, and (by default) manage the collapsible field's transient
 * expand/collapse/focus. Returns a {@link SearchFieldsHandle} — a disposer that also
 * exposes the managed `expanded` state per field id.
 */
declare function wireSearchFields(root: HTMLElement, { models, onSubmit, onEdit, editDelay, collapsible, keyboard, }?: WireSearchFieldsOptions): SearchFieldsHandle;

export { type SearchFieldCollapsibleOptions, type SearchFieldEdit, type SearchFieldKeyboardOptions, type SearchFieldSubmit, type SearchFieldTokenRemoval, type SearchFieldsHandle, type WireSearchFieldsOptions, flushSearchFieldEdits, wireSearchFields };
```

## `kerfjs/actions`

```ts
import { A as AttrSpec } from './attr-Cmu2ZoGO.js';
import { D as DelegateOptions } from './delegate--CrfgYtC.js';

/**
 * `kerfjs/actions` — the delegated action-table helper.
 *
 * The most-reinvented idiom across real kerf apps: one table of `data-action`
 * attribute specs used as the single source of truth for BOTH the JSX attribute
 * and the delegate selector, plus a hand-rolled `switch (dataset.action)`
 * dispatcher. This subpath blesses it as two thin helpers over the existing
 * `attr()` + `delegate()` — it does NOT replace them.
 *
 *   import { action, delegateActions } from 'kerfjs/actions';
 *
 *   const A = {
 *     select: action('select-file'),
 *     remove: action('remove-file'),
 *   };
 *
 *   // JSX — spread the attr (rename-safe; no hardcoded attribute name):
 *   //   <button {...A.select.attrs} data-id={id}>…</button>
 *
 *   // Wire the whole table with ONE delegated listener; returns a disposer:
 *   const dispose = delegateActions(root, 'click', {
 *     [A.select.value]: (_e, el) => selectFile(el.getAttribute('data-id')),
 *     [A.remove.value]: (_e, el) => removeFile(el.getAttribute('data-id')),
 *   });
 *
 * Contract: `delegateActions` returns a `() => void` disposer and holds no
 * per-instance state — the same shape as `delegate()`, which it builds on (so
 * it inherits the single-listener dispatch and the capture auto-promotion for
 * well-known non-bubbling event types). One event type per call, mirroring
 * `delegate()`; collect the disposers for a root that needs several.
 */

/**
 * A handler in a {@link delegateActions} table. Receives the DOM event and the
 * matched element (walk-up `closest()` match by default) — the same shape as a
 * `delegate()` handler.
 */
type ActionHandler<E extends Element = Element> = (event: Event, el: E) => void;
/**
 * `action(value)` — an {@link AttrSpec} on `data-action`. A thin specialization
 * of `attr('data-action', value)`: spread its `.attrs` in JSX and use its
 * `.value` as the handler-table key, so the action name lives in exactly one
 * place and can't drift between the markup and the dispatcher.
 */
declare function action<V extends string>(value: V): AttrSpec<'data-action', V>;
/** Options for {@link delegateActions}. Extends {@link DelegateOptions}. */
interface DelegateActionsOptions extends DelegateOptions {
    /**
     * The attribute the table keys on. Default `'data-action'`. Override it only
     * if you also author the specs with `attr(yourName, …)` instead of `action()`.
     */
    attr?: string;
}
/**
 * Wire a whole table of action handlers with ONE delegated listener.
 *
 * On `eventType`, the nearest element carrying the action attribute (walk-up
 * `closest()` by default; pass `{ match: 'direct' }` for an exact-element match)
 * is looked up in `table` by its attribute value, and the matching handler
 * runs. An element whose action is absent from the table is ignored — the same
 * behavior as a `switch (dataset.action)` with no matching `case`.
 *
 * Returns a `() => void` disposer. One event type per call (the smallest
 * surface, mirroring `delegate()`); collect the disposers when a root needs
 * several event types.
 */
declare function delegateActions<E extends Element = Element>(root: HTMLElement, eventType: string, table: Readonly<Record<string, ActionHandler<E>>>, options?: DelegateActionsOptions): () => void;

export { type ActionHandler, type DelegateActionsOptions, action, delegateActions };
```

## `@kerfjs/ui/badge`

```ts
import { SafeHtml } from 'kerfjs';
import { B as BoundText } from './bound-text-APboV7wZ.js';
import { CssColor, CssForegroundColor, CssLength } from './css-values.js';
import { S as SemanticTone } from './semantic-tone-CdW013KF.js';

/** @deprecated Use SemanticTone. */
type BadgeTone = SemanticTone;
type BadgeAppearance = 'quiet' | 'solid' | 'outline';
type BadgeShape = 'pill' | 'rounded';
/** Size of a text badge. A text-free dot is the separate `size: 'dot'` form. */
type BadgeSize = 'compact' | 'default';
/** App-owned colors for a solid text badge. Choose a pair with readable contrast. */
interface BadgePalette {
    fill: CssColor;
    foreground: CssForegroundColor;
}
/** Application `data-*` identity on the badge root; Badge-owned markers stay protected. */
type BadgeRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-tone'?: never;
    'data-appearance'?: never;
    'data-shape'?: never;
    'data-size'?: never;
    'data-has-icon'?: never;
    'data-truncate'?: never;
    'data-placement'?: never;
}>;
/**
 * `inline` (default) flows with its content; `corner` pins the badge to the
 * top-trailing corner of the control it sits in (an icon-only `Button`, or a
 * button in a `ToolbarControlGroup`), out of the pointer's way.
 */
type BadgePlacement = 'inline' | 'corner';
interface BadgeCommonProps {
    tone?: SemanticTone;
    placement?: BadgePlacement;
    /** Native tooltip text that explains the badge on hover. */
    title?: string;
    /** Safe `data-*` identity, such as a status band, on the badge root. */
    rootAttributes?: BadgeRootAttributes;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/** A badge that shows a short status, count, or category as visible text. */
interface BadgeTextProps extends BadgeCommonProps {
    /**
     * The visible text. A signal renders as a value hole that updates in place
     * without a host render (KF-DV0HVG); a truncating badge binds its tooltip
     * to the same signal.
     */
    children: SafeHtml | BoundText | number;
    /** Decorative leading icon, normally an unsized LucideIcon, 4px before the text. */
    icon?: SafeHtml;
    appearance?: BadgeAppearance;
    /** Override the semantic tone colors for a solid text badge. */
    palette?: BadgePalette;
    shape?: BadgeShape;
    size?: BadgeSize;
    /**
     * Cap the badge's width and truncate longer text with an ellipsis, for
     * app-supplied text such as a tag or category name. String and number
     * content becomes the native `title` tooltip unless `title` is supplied, so
     * the full text stays available on hover; SafeHtml content needs `title`.
     */
    maxWidth?: CssLength;
    /**
     * Accessible name that replaces the visible content when it is abbreviated
     * or symbolic (`"82% confidence"` for `82`); the badge is then exposed as a
     * labeled image.
     */
    label?: string;
    /** Hide a repeated visual badge from assistive technology. */
    ariaHidden?: boolean;
}
/** A labeled dot, announced as an image with its own accessible name. */
interface BadgeDotLabeled {
    /** Accessible name for the dot, for example `"New activity"`. */
    label: string;
    ariaHidden?: false;
}
/** A decorative dot whose meaning the owning component already announces. */
interface BadgeDotDecorative {
    label?: never;
    ariaHidden: true;
}
/**
 * A text-free status dot (the iOS "new content" dot): a small solid circle in
 * the badge's tone. It has no visible text, so it must either carry its own
 * accessible `label` (exposed as an image) or be `ariaHidden` because the
 * surrounding component already folds its meaning into an accessible name.
 */
type BadgeDotProps = BadgeCommonProps & {
    size: 'dot';
    children?: never;
    appearance?: never;
    palette?: never;
    shape?: never;
    maxWidth?: never;
} & (BadgeDotLabeled | BadgeDotDecorative);
type BadgeProps = BadgeTextProps | BadgeDotProps;
/** Compact, non-interactive metadata whose tone, emphasis, and shape are configured by props. */
declare function Badge(props: BadgeProps): SafeHtml;

export { Badge, type BadgeAppearance, type BadgeDotProps, type BadgePalette, type BadgePlacement, type BadgeProps, type BadgeRootAttributes, type BadgeShape, type BadgeSize, type BadgeTextProps, type BadgeTone, SemanticTone };
```

## `@kerfjs/ui/chip`

```ts
import { SafeHtml } from 'kerfjs';
import { S as SemanticTone } from './semantic-tone-CdW013KF.js';
import { BadgeAppearance, BadgeShape, BadgeSize } from './badge.js';
import './bound-text-APboV7wZ.js';
import './css-values.js';

/**
 * A chip color role: a shared semantic tone, or `inherit`, which follows the
 * surrounding foreground (a chip inside a `brand-loud` ContentItem bubble)
 * and derives its fill, border, and focus ring from `currentColor`.
 */
type ChipTone = SemanticTone | 'inherit';
/** Safe `data-*` identity on a Chip root; Chip-owned attributes are protected. */
type ChipRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-tone'?: never;
    'data-appearance'?: never;
    'data-shape'?: never;
    'data-size'?: never;
    'data-disabled'?: never;
    'data-truncate'?: never;
    'data-item-id'?: never;
    'data-link'?: never;
    'data-action'?: never;
}>;
interface ChipCommonProps {
    /** Decorative leading icon, normally an unsized LucideIcon. */
    icon?: SafeHtml;
    tone?: ChipTone;
    appearance?: BadgeAppearance;
    shape?: BadgeShape;
    size?: BadgeSize;
    disabled?: boolean;
    /** Native plain-text hint on the chip root. */
    title?: string;
    /** Record identifier available to an application delegated action handler. */
    itemId?: string;
    /**
     * Safe `data-*` identity on the chip root (a plain, link, or action chip),
     * for tests and delegated handlers; use `itemId` for the record id.
     */
    rootAttributes?: ChipRootAttributes;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
type ChipLabelProps = {
    children: SafeHtml | string | number;
    truncate?: false;
} | {
    children: string;
    truncate: true;
};
interface ChipNoLinkProps {
    href?: never;
    ariaLabel?: never;
    download?: never;
    external?: never;
}
interface ChipNoActionProps {
    action?: never;
    actionLabel?: never;
}
/**
 * An action chip renders its whole root as a native
 * `<button type="button">` carrying `data-action` (and `data-item-id`) for an
 * application delegated handler. It cannot also be a link or carry a remove
 * button, because nested interactive content is invalid.
 */
interface ChipActionProps {
    /** Delegated action name; the chip renders as a native `<button>`. */
    action: string;
    /**
     * Accessible name when the visible label alone is unclear, such as
     * "Insert filter is:mine". Start it with, or include, the visible label so
     * speech input still matches.
     */
    actionLabel?: string;
    href?: never;
    ariaLabel?: never;
    download?: never;
    external?: never;
    removeAction?: never;
    removeLabel?: never;
}
/**
 * A link chip renders a native `<a>` with Chip geometry. It cannot also carry
 * a remove button, because a button inside a link is invalid.
 */
interface ChipLinkProps {
    /** Native destination; the chip renders as an `<a>`. */
    href: string;
    /** Accessible name for the link. Include its visible text. */
    ariaLabel?: string;
    /** Download the destination: `true`, or the suggested file name. */
    download?: string | boolean;
    /** Open in a new tab with a safe rel and announce that behavior. */
    external?: boolean;
    removeAction?: never;
    removeLabel?: never;
    action?: never;
    actionLabel?: never;
}
/**
 * A plain chip, a removable chip (a delegated action plus a specific
 * accessible name), a link chip (`href`, optional `download`/`external`), or
 * an action chip (`action`, optional `actionLabel`) whose whole body is a
 * native button.
 */
type ChipProps = ChipCommonProps & ChipLabelProps & (({
    removeAction: string;
    removeLabel: string;
} & ChipNoLinkProps & ChipNoActionProps) | ({
    removeAction?: never;
    removeLabel?: never;
} & ChipNoLinkProps & ChipNoActionProps) | ChipLinkProps | ChipActionProps);
/**
 * A short label with an optional native remove button, a native link when
 * `href` is set, or a native button when `action` is set. The application
 * owns removal, the link destination, and the action handler.
 */
declare function Chip({ children, icon, truncate, tone, appearance, shape, size, disabled, title, itemId, rootAttributes, className, slot, href, ariaLabel, download, external, removeAction, removeLabel, action, actionLabel, }: ChipProps): SafeHtml;

export { Chip, type ChipProps, type ChipRootAttributes, type ChipTone };
```

## `@kerfjs/ui/lucide-icon`

```ts
import { SafeHtml } from 'kerfjs';
import { IconNode } from 'lucide';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssForegroundColor } from './css-values.js';

type LucideNode = IconNode;
type LucideIconSize = 'xs' | 's' | 'm' | 'l' | 'xl' | number;
interface LucideIconProps {
    icon: LucideNode;
    name: string;
    /** Outline by default; solid fills compatible glyphs with the current text color. */
    appearance?: 'outline' | 'solid';
    className?: string;
    /** Foreground color; omit to inherit the surrounding text color. */
    color?: CssForegroundColor;
    /** Flow with surrounding text instead of occupying a block. */
    inline?: boolean;
    /** The icon's accessible name; without it the icon is decorative. */
    label?: string;
    /**
     * Hover text, as an SVG `<title>`: a status icon's explanation ("Session
     * halted"). With `label`, the label stays the accessible name; alone, the
     * title also names the icon. The whole icon box shows it, not just its
     * strokes.
     */
    title?: string;
    /** Named icon scale or positive pixel size, converted to rem. Omit for 1em. */
    size?: LucideIconSize;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/** Render a Lucide-compatible icon node without copying icon SVG strings. */
declare function LucideIcon({ icon, name, appearance, className, color, inline, label, title, size, slot, rootAttributes, }: LucideIconProps): SafeHtml;

export { LucideIcon, type LucideIconProps, type LucideIconSize, type LucideNode };
```

## `@kerfjs/ui/backdrop-image`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { S as StructuralRootAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength, CssColor } from './css-values.js';

/** How a single image fills the backdrop (`object-fit`). */
type BackdropImageFit = 'cover' | 'contain' | 'fill';
/** Which part of the image stays in view when it is cropped. */
type BackdropImagePosition = 'center' | 'top' | 'bottom' | 'left' | 'right' | 'top left' | 'top right' | 'bottom left' | 'bottom right';
/** Tile the image as a background instead of fitting one copy. */
type BackdropImageRepeat = 'repeat' | 'repeat-x' | 'repeat-y';
/**
 * How far the image lags the scroll: `none` scrolls with the content,
 * `subtle` lags by 35%, and a number from 0 to 1 is the lag factor (0.5
 * moves the image at half the scroll speed).
 */
type BackdropImageParallax = 'none' | 'subtle' | number;
/**
 * A dimming layer under `overlay` content: `bottom` darkens toward the
 * block end where a title sits, `full` dims the whole image evenly.
 */
type BackdropImageScrim = 'none' | 'bottom' | 'full';
/**
 * A scroll-linked progressive blur: a statically blurred copy of the image
 * fades in as the image block scrolls away. Only the copy's opacity (and the
 * optional dim layer's) animates; the blur itself is set once.
 */
interface BackdropImageBlur {
    /**
     * CSS blur radius applied once to the copy. Default 24px; with
     * `blurredSrc` the default is no filter, since that asset is already soft.
     */
    radius?: CssLength;
    /**
     * An app-supplied pre-blurred or low-resolution copy of the image, used
     * instead of filtering `src`.
     */
    blurredSrc?: string;
    /**
     * Peak opacity, from 0 to 1, of a black dim layer that ramps in with the
     * blur. Default 0 (no dim layer).
     */
    dim?: number;
}
type BackdropImageRootAttributes = StructuralRootAttributes & Readonly<{
    'data-component'?: never;
    'data-blur'?: never;
    'data-parallax'?: never;
    'data-scrim'?: never;
    'data-fade'?: never;
    'data-repeat'?: never;
    'data-under-chrome'?: never;
    'data-aspect-ratio'?: never;
    'data-inline-bleed'?: never;
    'data-defer-offscreen'?: never;
}>;
interface BackdropImageCommonProps {
    /** Image URL. */
    src: string;
    /**
     * Accessible description of the image. Pass `''` for a decorative image
     * that only sets a mood; assistive technology then skips it.
     */
    alt: string;
    /** Which part of a cropped image stays in view. Default `center`. */
    position?: BackdropImagePosition;
    /** Height of the image block. Default 320px (`remify(320)`). */
    height?: CssLength;
    /** Reserve image height from its width, useful for an inline card. Cannot be combined with `height`. */
    aspectRatio?: number;
    /** Native image loading behavior. Omit for the browser default. */
    loading?: 'eager' | 'lazy';
    /** Bleed to a Pane's inline content edges. Set false when embedded in a card. Defaults to true. */
    bleedInline?: boolean;
    /** How far the image lags the scroll. Default `none`. */
    parallax?: BackdropImageParallax;
    /**
     * The color the image fades into at its block end. It also paints the
     * whole surface, so `children` below the image sit on the same color and
     * the page reads as one surface. Omit for a hard edge with no surface.
     */
    fadeTo?: CssColor;
    /**
     * Blur the image progressively as it scrolls away, by cross-fading a
     * statically blurred copy. Static (unblurred) wherever parallax is.
     */
    blur?: BackdropImageBlur;
    /**
     * Skip painting the image hero while it is off screen in a long feed.
     * Fewer compositor layers, but a large scroll jump (scrollbar drag,
     * End/Home) paints newly visible heroes blank for a frame.
     */
    deferOffscreen?: boolean;
    /**
     * Run the image up beneath the scroller's block-start inset: an overlay or
     * clear Pane header, NavStack chrome handed to a view's Pane, and the top
     * safe area, the way a media page's artwork fills the screen behind
     * transparent chrome. The visible image keeps `height` below that inset,
     * and `overlay` content stays clear of the chrome. Place the image first in
     * the Pane's content; it reads the Pane's
     * `--kui-pane-content-inset-block-start`. Default `false`.
     */
    underChrome?: boolean;
    /** Dim the image under `overlay` content. Default `none`. */
    scrim?: BackdropImageScrim;
    /** Content laid over the image's block end, such as a title and actions. */
    overlay?: KerfUiContent;
    /** Content that continues below the image on the `fadeTo` surface. */
    children?: KerfUiContent;
    id?: string;
    className?: string;
    /** Safe `data-*`, `aria-*`, and structural `role` metadata on the root. */
    rootAttributes?: BackdropImageRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/** One fitted image, with optional responsive candidates. */
interface BackdropImageSingleProps extends BackdropImageCommonProps {
    repeat?: undefined;
    /** Responsive image candidates (`srcset`). */
    srcset?: string;
    /** Rendered-size hints for `srcset` (`sizes`). */
    sizes?: string;
    /** How the image fills the block. Default `cover`. */
    fit?: BackdropImageFit;
}
/** A tiled background image at its natural size. */
interface BackdropImageTiledProps extends BackdropImageCommonProps {
    repeat: BackdropImageRepeat;
    srcset?: never;
    sizes?: never;
    fit?: never;
}
type BackdropImageProps = BackdropImageSingleProps | BackdropImageTiledProps;
/**
 * An image backdrop at the top of a scrolling Pane or NavStack view: the
 * image can lag the scroll (parallax on a scroll-driven, compositor-only
 * transform), fade through a mask into `fadeTo`, and that color keeps
 * painting under `children` so the page reads as one surface. Kerf owns the
 * static fallbacks: no parallax without scroll-driven animation support,
 * under reduced motion, under `data-kui-effects="static"`, or on a
 * slow-update display, and a hard edge onto solid `fadeTo` under reduced
 * transparency.
 */
declare function BackdropImage(props: BackdropImageProps): kerfjs.SafeHtml;

export { BackdropImage, type BackdropImageBlur, type BackdropImageFit, type BackdropImageParallax, type BackdropImagePosition, type BackdropImageProps, type BackdropImageRepeat, type BackdropImageScrim, type BackdropImageSingleProps, type BackdropImageTiledProps };
```

## `@kerfjs/ui/scroll-effect`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

/**
 * The part of the wrapper's view timeline an effect runs over, as the CSS
 * named timeline ranges: `entry` while it scrolls into view, `exit` while it
 * scrolls out, `cover` from first to last visible pixel, and `contain` while
 * it is fully in view (or fully covers the view).
 */
type ScrollEffectRange = 'entry' | 'exit' | 'cover' | 'contain';
/** Where an effect runs, shared by every preset. */
interface ScrollEffectRangeOptions {
    /** The timeline range. Each preset has its own default. */
    range?: ScrollEffectRange;
    /** Where the effect starts within `range`, from 0 to 100 percent. Default 0. */
    rangeStart?: number;
    /** Where the effect ends within `range`, from 0 to 100 percent. Default 100. */
    rangeEnd?: number;
}
/**
 * The content lags the scroll by `lag` (0 to 1; `subtle` is 0.35), the way
 * BackdropImage's parallax does. Over `exit` (the default) it moves by the lag
 * times its own height, which is exactly the lag factor of the scroll there;
 * over `entry` it settles into place, and over `cover` or `contain` it passes
 * its resting place halfway. The wrapper clips the moving content.
 */
interface ScrollEffectParallax extends ScrollEffectRangeOptions {
    kind: 'parallax';
    lag?: number | 'subtle';
}
/** The content fades in from transparent. Default range `entry`. */
interface ScrollEffectReveal extends ScrollEffectRangeOptions {
    kind: 'reveal';
}
/** The content fades out to transparent. Default range `exit`. */
interface ScrollEffectFade extends ScrollEffectRangeOptions {
    kind: 'fade';
}
/**
 * The content scales from `from` to `to` (each above 0, at most 2; defaults
 * 0.96 and 1) around its center. Default range `entry`. The wrapper clips a
 * scale above 1.
 */
interface ScrollEffectScale extends ScrollEffectRangeOptions {
    kind: 'scale';
    from?: number;
    to?: number;
}
/**
 * A black layer over the content ramps to opacity `to` (0 to 1; default
 * 0.5). Default range `exit`.
 */
interface ScrollEffectDim extends ScrollEffectRangeOptions {
    kind: 'dim';
    to?: number;
}
/** One scroll-linked effect preset. */
type ScrollEffectSpec = ScrollEffectParallax | ScrollEffectReveal | ScrollEffectFade | ScrollEffectScale | ScrollEffectDim;
type ScrollEffectKind = ScrollEffectSpec['kind'];
interface ScrollEffectProps {
    /**
     * The effects. They compose: transforms stack in array order (the first is
     * outermost) and opacities multiply, so `reveal` on `entry` with `fade` on
     * `exit` fades content in and out. Repeating a kind stacks it the same way
     * (each `dim` adds its own overlay).
     */
    effects: readonly ScrollEffectSpec[];
    /** The content the effects apply to. */
    children?: KerfUiContent;
    /** Application `data-*` metadata on the root, such as an editor node
     * marker; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * Applies scroll-linked effects to any content without a scroll listener:
 * each effect animates only `transform` or `opacity` on the wrapper's own
 * CSS view timeline, which the compositor runs. Kerf owns the static
 * fallbacks: the content rests in place, fully visible and undimmed, without
 * scroll-driven animation support, under reduced motion, under
 * `data-kui-effects="static"`, on slow-update displays, and under reduced
 * transparency, increased contrast, or forced colors.
 */
declare function ScrollEffect({ effects, children, rootAttributes, }: ScrollEffectProps): kerfjs.SafeHtml;

export { ScrollEffect, type ScrollEffectDim, type ScrollEffectFade, type ScrollEffectKind, type ScrollEffectParallax, type ScrollEffectProps, type ScrollEffectRange, type ScrollEffectRangeOptions, type ScrollEffectReveal, type ScrollEffectScale, type ScrollEffectSpec };
```

## `@kerfjs/ui/wire-toolbar-visibility`

```ts
type Root = HTMLElement | Document;
/**
 * Wire ToolbarText and ToolbarControlGroup width thresholds below root.
 * Below is strict: hideBelow hides at width < threshold; showBelow hides at
 * width >= threshold. Percentages use the closest Toolbar's content box;
 * em and custom properties use the item's own inherited context. Invalid,
 * negative, unresolved, or contradictory thresholds leave the item visible.
 * This helper changes only a component-owned visibility marker. Existing
 * CSS visibility policies still apply. Dispose with the owning application.
 */
declare function wireToolbarVisibility(root: Root): () => void;

export { wireToolbarVisibility };
```

## `@kerfjs/ui/surface-scaffold`

```ts
import { n as DialogSurfaceSize, f as DialogSurfaceHeight, g as DialogSurfaceMaxHeight, c as DialogSurfaceBodyLayout, S as SurfaceInset } from './dialog-surface-controller-Bzj3AdDF.js';
export { D as DialogCloseSource, a as DialogRequestCloseDetail, b as DialogSurface, q as DialogSurfaceCloseEmphasis, d as DialogSurfaceFooterPresentation, e as DialogSurfaceHeaderPresentation, h as DialogSurfaceName, i as DialogSurfaceOptions, j as DialogSurfacePresentation, k as DialogSurfaceProps, l as DialogSurfaceRootAttributes, m as DialogSurfaceSheetMotion, r as DialogSurfaceStack, o as closeDialog, p as openDialog, s as syncDialogStack, w as wireDialogStack } from './dialog-surface-controller-Bzj3AdDF.js';
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { CssLength } from './css-values.js';
import { A as AnchorName } from './anchor-name-BZ1rpxaw.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

/**
 * Where a popover surface appears: `overlay` in the top layer, or `embedded`
 * in document flow (a static preview). Shared by PopoverDialogSurface and
 * PinnablePopoverSurface.
 */
type SurfacePresentation = 'overlay' | 'embedded';

/**
 * Where a PopoverDialogSurface appears: the top layer, or in flow. An alias
 * of the shared {@link SurfacePresentation}.
 */
type PopoverDialogSurfacePresentation = SurfacePresentation;
/** How an overlay PopoverDialogSurface closes: light dismiss, or its own controls. */
type PopoverDialogSurfaceDismiss = 'light' | 'manual';
/** Application `data-*` metadata on the surface root. */
type PopoverDialogSurfaceDataAttributes = Readonly<Record<`data-${string}`, string>>;
type PopoverDialogSurfaceName = {
    label: string;
    labelledBy?: never;
} | {
    label?: never;
    labelledBy: string;
};
type PopoverDialogSurfaceProps = PopoverDialogSurfaceName & {
    /** The root id: what an opening control's `popovertarget` names. */
    id?: string;
    /**
     * Id of the element whose text is the dialog's accessible description,
     * such as a title `ToolbarText`'s `descriptionId`; rendered as
     * `aria-describedby` on the `role="dialog"` root.
     */
    describedBy?: string;
    children: KerfUiContent;
    /**
     * `overlay` (default) is a native `popover="auto"` in the top layer:
     * non-modal, light dismiss (Escape or a press outside), nothing inert.
     * `embedded` renders the same surface in flow for a catalog or inline use.
     */
    presentation?: PopoverDialogSurfacePresentation;
    /**
     * How an overlay closes. `light` (default) is `popover="auto"`: Escape or a
     * press outside closes it. `manual` is `popover="manual"`: only its own
     * controls (`popovertargetaction="hide"`) or `hidePopover()` close it, for a
     * request the person must answer. Ignored when `embedded`.
     */
    dismiss?: PopoverDialogSurfaceDismiss;
    /**
     * KF-T1V86Q: a CSS anchor name (a dashed ident such as `--app-main`) the
     * open overlay docks to: centered on the bottom edge of the element whose
     * `anchor-name` it is, inset by `viewportGutter`. The application names
     * that element (its shell's main column). Engines without CSS anchor
     * positioning keep the centered top-layer placement. Ignored when
     * `embedded`.
     */
    anchorName?: AnchorName;
    /** Preferred width preset: 400px, 560px (default), or 800px. */
    size?: DialogSurfaceSize;
    /** Preferred width; takes precedence over `size`, within the viewport cap. */
    preferredWidth?: CssLength;
    /** Definite height, bounded by the dynamic viewport minus both gutters. */
    height?: DialogSurfaceHeight;
    /** Height cap, bounded the same way, for a surface that sizes to content. */
    maxHeight?: DialogSurfaceMaxHeight;
    /** Edge clearance on each side of the viewport (default 16px). */
    viewportGutter?: CssLength;
    /**
     * Body layout (default `flow`); `fill` lets one child own the surface and
     * `fill-last` stacks fixed rows above one filling last child.
     */
    bodyLayout?: DialogSurfaceBodyLayout;
    rootAttributes?: PopoverDialogSurfaceDataAttributes;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
};
/**
 * A non-modal dialog surface on the native Popover API: Kerf's dialog chrome,
 * viewport-bounded size, and single-child fill without application CSS.
 * Open it with a `popovertarget` control or `showPopover()`; it light
 * dismisses and leaves the page interactive. Use `DialogSurface` when the
 * task must block the page.
 */
declare function PopoverDialogSurface({ id, children, label, labelledBy, describedBy, presentation, dismiss, anchorName, size, preferredWidth, height, maxHeight, viewportGutter, bodyLayout, rootAttributes, className, slot, }: PopoverDialogSurfaceProps): kerfjs.SafeHtml;

/**
 * Where a PinnablePopoverSurface appears: the top layer, or in flow. An alias
 * of the shared {@link SurfacePresentation}.
 */
type PinnablePopoverSurfacePresentation = SurfacePresentation;
interface PinnablePopoverSurfaceProps {
    /**
     * The root id: what an opening control's `popoverTarget` names. The title
     * and the move description derive their ids from it.
     */
    id: string;
    /** The title text: the surface's accessible name and its move handle's. */
    label: string;
    /**
     * Id of the element whose text describes the surface, rendered as
     * `aria-describedby` on the `role="dialog"` root.
     */
    describedBy?: string;
    /** The body content, below the header. */
    children: KerfUiContent;
    /**
     * Controls before the Pin and Close buttons in the header (the only header
     * controls when both are omitted).
     */
    headerActions?: KerfUiContent;
    /**
     * `overlay` (default) is a native `popover="manual"` in the top layer that
     * `wirePinnablePopover` places, dismisses, and moves; `embedded` renders
     * the same surface in flow for a catalog or an inline preview.
     */
    presentation?: PinnablePopoverSurfacePresentation;
    /**
     * Render it pinned: an `embedded` preview of the pinned state. An
     * overlay's pinned state belongs to `wirePinnablePopover`; pass `pinned`
     * there to restore it.
     */
    pinned?: boolean;
    /** Preferred width preset: 400px, 560px (default), or 800px. */
    size?: DialogSurfaceSize;
    /** Preferred width; takes precedence over `size`, within the viewport cap. */
    preferredWidth?: CssLength;
    /** Definite height, bounded by the dynamic viewport minus both gutters. */
    height?: DialogSurfaceHeight;
    /** Minimum height, capped by maxHeight and the available viewport. Resizable overlays default to 160px. */
    minHeight?: CssLength;
    /** Height cap, bounded the same way, for a surface that sizes to content. */
    maxHeight?: DialogSurfaceMaxHeight;
    /**
     * Edge clearance on each side of the viewport (default 16px): the surface
     * is placed, dragged, and moved inside it.
     */
    viewportGutter?: CssLength;
    /**
     * Body layout (default `flow`); `fill` lets one child own the body and
     * `fill-last` stacks fixed rows above one filling last child.
     */
    bodyLayout?: DialogSurfaceBodyLayout;
    /** Body edge clearance; none lets content owners meet the surface edges. Default default (8px). */
    bodyInset?: SurfaceInset;
    /** Add a bottom-edge handle that resizes by drag or arrow key without changing pin state. */
    resizeFromBottom?: boolean;
    /**
     * `false` makes it a persistent floating panel: always pinned, with no Pin
     * toggle, it never re-anchors or closes on a press outside (KF-850ZRF).
     * It still drags by its title, moves with the arrow keys, resizes, and
     * stays inside the viewport gutter. Default `true`.
     */
    pinnable?: boolean;
    /**
     * `false` omits the header Close button, for a surface whose visibility an
     * application control owns (it calls `hidePopover()` or toggles a
     * `popoverTarget`). Escape then closes it only when `wirePinnablePopover`
     * is given `closeOnEscape: true`. Default `true`.
     */
    closable?: boolean;
    /** The Pin toggle's accessible name (default `Pin`); unused when not pinnable. */
    pinLabel?: string;
    /** The close button's accessible name (default `Close`). */
    closeLabel?: string;
    /**
     * The move handle's accessible description of the pointer and keyboard
     * move. The default adds "Moving it pins it." only when the surface is
     * `pinnable`; a persistent surface is always pinned.
     */
    moveDescription?: string;
    rootAttributes?: PopoverDialogSurfaceDataAttributes;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A non-modal surface a person can pin and move. Transient by default: it
 * opens below the control that opened it and closes on Escape or a press
 * outside. Pinned (by its header Pin toggle or `pinPopover()`), it stays
 * open while the page is used, drags by its title, moves with the arrow
 * keys, resizes, and stays inside the viewport gutter. Open it with a
 * `popoverTarget` control or `showPopover()`, and call `wirePinnablePopover()`
 * once for its placement, dismissal, and movement; the application stores
 * what `onChange` reports. `pinnable={false}` makes it a persistent floating
 * panel and `closable={false}` leaves its visibility to an application
 * control. Use `PopoverDialogSurface` for a dialog that only ever
 * light-dismisses.
 */
declare function PinnablePopoverSurface({ id, label, describedBy, children, headerActions, presentation, pinned, size, preferredWidth, height, minHeight, maxHeight, viewportGutter, bodyLayout, bodyInset, resizeFromBottom, pinnable, closable, pinLabel, closeLabel, moveDescription, rootAttributes, className, slot, }: PinnablePopoverSurfaceProps): kerfjs.SafeHtml;

type PopupSurfaceInset = 'none' | 'compact' | 'default' | /** @deprecated Use default. */ 'standard' | /** @deprecated Use none. */ 'list-zero';
interface PopupSurfaceProps {
    children: KerfUiContent;
    inset?: PopupSurfaceInset;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/** Configure recurring Web Awesome dropdown-menu geometry without consumer ::part() CSS. */
declare function PopupSurface({ children, inset, className, slot, rootAttributes, }: PopupSurfaceProps): kerfjs.SafeHtml;

/**
 * Where a pinned PinnablePopoverSurface sits: its top-left corner in viewport
 * px, and the size the person resized it to (omitted until they do).
 */
interface PinnablePopoverPlacement {
    readonly x: number;
    readonly y: number;
    readonly width?: number;
    readonly height?: number;
}
/** What changed a PinnablePopoverSurface's pinned state or placement. */
type PinnablePopoverChangeReason = 'pin' | 'unpin' | 'move' | 'resize';
/** What `wirePinnablePopover`'s `onChange` reports. */
interface PinnablePopoverChange {
    readonly pinned: boolean;
    /** Placement and saved size; transient surfaces use only the size. */
    readonly placement: PinnablePopoverPlacement | null;
    readonly reason: PinnablePopoverChangeReason;
}
interface PinnablePopoverOptions {
    /**
     * The element a transient surface opens below (or above, without room
     * below). Default: the first control whose `popovertarget` names the
     * surface. Without one, a transient surface opens centered.
     */
    anchor?: Element | (() => Element | null);
    /**
     * Start pinned, as the application last stored it. A persistent surface
     * (`pinnable={false}`) is always pinned and ignores this.
     */
    pinned?: boolean;
    /** Placement and size to restore; transient surfaces ignore x and y. */
    placement?: PinnablePopoverPlacement;
    /** An arrow key's move, in px (default 8). */
    step?: number;
    /** A Shift+arrow move, in px (default 40). */
    largeStep?: number;
    /**
     * Whether Escape, with focus inside the pinned surface, closes it. Default:
     * `true` unless the surface was rendered `closable={false}`, whose
     * visibility belongs to an application control.
     */
    closeOnEscape?: boolean;
    /**
     * Called when the person (or `pinPopover`) pins, unpins, moves, or resizes
     * the surface. A clamp after a window resize is not reported: the surface
     * returns to the reported placement when the window has room again.
     */
    onChange?: (change: PinnablePopoverChange) => void;
}
/** Whether `surface` is pinned (its rendered state when it is not wired). */
declare function isPopoverPinned(surface: HTMLElement): boolean;
/**
 * Pin (or, with `false`, unpin) a wired PinnablePopoverSurface, as its
 * header Pin toggle does. Pinned, it no longer closes on a press outside
 * and keeps where it is; unpinned, it returns below its anchor. Reported
 * through `onChange`. Does nothing to a surface that is not wired, and a
 * persistent (`pinnable={false}`) surface never unpins.
 */
declare function pinPopover(surface: HTMLElement, pinned?: boolean): void;
/**
 * Give an overlay PinnablePopoverSurface its behavior: placement below its
 * anchor while transient, a press outside or Escape closing it; the Pin
 * toggle; a drag by the header and the arrow keys on the focused title
 * (Shift for `largeStep`) moving it, which pins it; resizing without changing
 * pin state; and a clamp inside the viewport gutter, kept after a window
 * resize. Pinned, it closes only by Escape (with focus inside it), its Close
 * button, or `hidePopover()`. A persistent surface (`pinnable={false}`) is
 * always pinned; with `closable={false}` only the application closes it,
 * unless `closeOnEscape` is set. The state survives application re-renders and
 * closing; `onChange` reports it for the application to store. An
 * `embedded` surface is left alone. Returns a disposer.
 */
declare function wirePinnablePopover(surface: HTMLElement, options?: PinnablePopoverOptions): () => void;

export { DialogSurfaceBodyLayout, DialogSurfaceHeight, DialogSurfaceMaxHeight, DialogSurfaceSize, type PinnablePopoverChange, type PinnablePopoverChangeReason, type PinnablePopoverOptions, type PinnablePopoverPlacement, PinnablePopoverSurface, type PinnablePopoverSurfacePresentation, type PinnablePopoverSurfaceProps, PopoverDialogSurface, type PopoverDialogSurfaceDataAttributes, type PopoverDialogSurfaceDismiss, type PopoverDialogSurfacePresentation, type PopoverDialogSurfaceProps, PopupSurface, type PopupSurfaceInset, type PopupSurfaceProps, SurfaceInset, type SurfacePresentation, isPopoverPinned, pinPopover, wirePinnablePopover };
```

## `@kerfjs/ui/list-detail-dialog`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { CssLength } from './css-values.js';
import { SplitViewListWidth } from './split-view.js';
import { n as DialogSurfaceSize, f as DialogSurfaceHeight, g as DialogSurfaceMaxHeight, l as DialogSurfaceRootAttributes } from './dialog-surface-controller-Bzj3AdDF.js';
export { D as DialogCloseSource, a as DialogRequestCloseDetail, o as closeDialog, p as openDialog } from './dialog-surface-controller-Bzj3AdDF.js';
import './extension-attributes-CnqvBmj3.js';
import './nav-stack-IKSMxo2A.js';
import './list.js';
import './flex-alignment-4ms8ZbV8.js';
import './scroll-clearance-BikHljTc.js';
import './sides-BPSWde0A.js';
import './pane.js';
import './anchor-name-BZ1rpxaw.js';
import './surface-tint-DQgYCaP9.js';
import './panel-toolbar-CEcHHDkn.js';
import './toolbar.js';
import './lucide-icon.js';
import 'lucide';
import './toolbar-text.js';
import './bound-text-APboV7wZ.js';
import './resizable-region.js';

/** The list column: a secondary title, its own controls, and the list. */
interface ListDetailDialogList {
    /**
     * The column's title, at the default toolbar size so it reads as pane
     * identity beside the detail's primary title. On compact devices it titles
     * the root view.
     */
    title: string;
    /** Controls after the title in the column's header, such as a `ToolbarControlGroup`. */
    toolbar?: KerfUiContent;
    /** The list, usually a `List` of selectable `ListItem`s. */
    content: KerfUiContent;
    /** Content pinned below the list, such as an add control. */
    footer?: KerfUiContent;
    /**
     * The column's width on roomy devices (default 280px, at most 40% of the
     * dialog's width).
     */
    width?: SplitViewListWidth;
}
/** The detail column: the dialog's primary title, actions, and close control. */
interface ListDetailDialogDetail {
    /**
     * The dialog's primary title: an xl heading at the top of the detail
     * column on roomy devices, and the pushed view's title on compact devices.
     */
    title: string;
    /** A short supporting line under the roomy title. */
    description?: string;
    /**
     * Header controls before the close control, such as a
     * `ToolbarControlGroup`. Primary record actions usually go in `footer`.
     */
    actions?: KerfUiContent;
    /** The selected item's detail. */
    content: KerfUiContent;
    /** Content pinned below the detail, usually its buttons. */
    footer?: KerfUiContent;
}
/**
 * Application `data-*` identity on the dialog root, such as `data-key`; the
 * dialog's own configuration attributes stay protected.
 */
type ListDetailDialogRootAttributes = DialogSurfaceRootAttributes;
interface ListDetailDialogProps {
    /**
     * The dialog's id, for `openDialog(document.getElementById(id))`. Also
     * prefixes the ids of the split and the detail title.
     */
    id: string;
    /** The dialog's accessible name. */
    label: string;
    /**
     * Id of the element whose text is the dialog's accessible description,
     * such as app-owned summary copy. The detail's `description` describes the
     * selection, not the dialog, so it is not wired automatically.
     */
    describedBy?: string;
    list: ListDetailDialogList;
    detail: ListDetailDialogDetail;
    /**
     * One pane at a time: derive from `deviceClass().value.compact`. The dialog
     * fills the screen and drills from the list into the detail as a
     * `NavStack`; every view keeps the close control.
     */
    compact?: boolean;
    /**
     * Render in flow and always shown (DialogSurface `presentation="embedded"`)
     * instead of as a modal, for a catalog, an inline preview, or a document. It
     * keeps its `height`; `openDialog` and `closeDialog` leave it alone.
     */
    embedded?: boolean;
    /** On compact devices, whether the detail is pushed over the list. */
    detailActive?: boolean;
    /** The compact back control's accessible name (default `Back`). */
    backLabel?: string;
    /** The close control's accessible name (default `Close`). */
    closeLabel?: string;
    /** Close on a press on the backdrop; otherwise the panel pulses. */
    lightDismiss?: boolean;
    /** Roomy preferred width preset (default `large`). */
    size?: DialogSurfaceSize;
    /** Roomy preferred width; takes precedence over `size`. */
    preferredWidth?: CssLength;
    /** Roomy definite height (default 560px), bounded by the viewport. */
    height?: DialogSurfaceHeight;
    /** Roomy height cap in place of a definite height. */
    maxHeight?: DialogSurfaceMaxHeight;
    /** Roomy edge clearance from the viewport. */
    viewportGutter?: CssLength;
    rootAttributes?: ListDetailDialogRootAttributes;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A list-detail dialog: a modal whose list column and detail column each run
 * its full height. The list column carries a secondary title and its own
 * controls; the detail column carries the dialog's primary title, its
 * actions, and the close control, so the divider between them runs from top
 * to bottom. On compact devices it fills the screen and becomes a `NavStack`
 * that drills from the list into the detail. Open it with `openDialog()`;
 * the app owns the selection and, on compact devices, `detailActive` (the
 * stack's back control dispatches `nav-back`). Built from `DialogSurface`,
 * `SplitView`, and `Pane`.
 */
declare function ListDetailDialog({ id, label, describedBy, list, detail, compact, embedded, detailActive, backLabel, closeLabel, lightDismiss, size, preferredWidth, height, maxHeight, viewportGutter, rootAttributes, className, slot, }: ListDetailDialogProps): kerfjs.SafeHtml;

export { ListDetailDialog, type ListDetailDialogDetail, type ListDetailDialogList, type ListDetailDialogProps, type ListDetailDialogRootAttributes };
```

## `@kerfjs/ui/workbench-dialog`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { CssLength } from './css-values.js';
import { WorkbenchMainBottomToolbar, WorkbenchPanel } from './workbench.js';
import { n as DialogSurfaceSize, f as DialogSurfaceHeight, g as DialogSurfaceMaxHeight, l as DialogSurfaceRootAttributes } from './dialog-surface-controller-Bzj3AdDF.js';
export { D as DialogCloseSource, a as DialogRequestCloseDetail, o as closeDialog, p as openDialog } from './dialog-surface-controller-Bzj3AdDF.js';
import './nav-stack-IKSMxo2A.js';
import './list.js';
import './extension-attributes-CnqvBmj3.js';
import './flex-alignment-4ms8ZbV8.js';
import './scroll-clearance-BikHljTc.js';
import './sides-BPSWde0A.js';
import './pane.js';
import './anchor-name-BZ1rpxaw.js';
import './surface-tint-DQgYCaP9.js';
import './panel-toolbar-CEcHHDkn.js';
import './toolbar.js';
import './lucide-icon.js';
import 'lucide';
import './toolbar-text.js';
import './bound-text-APboV7wZ.js';
import './resizable-region.js';

/**
 * Application `data-*` identity on the dialog root, such as `data-key`; the
 * dialog's own configuration attributes stay protected.
 */
type WorkbenchDialogRootAttributes = DialogSurfaceRootAttributes;
interface WorkbenchDialogProps {
    /**
     * The dialog's id, for `openDialog(document.getElementById(id))`. The
     * Workbench inside is `<id>-workbench`, so its rails are
     * `<id>-workbench-left-rail` and `<id>-workbench-right-rail`.
     */
    id: string;
    /** The dialog's accessible name. */
    label: string;
    /** The dialog's primary title: an xl heading in the work area's toolbar. */
    title: string;
    /**
     * A short supporting line under the title. It is the dialog's accessible
     * description (`aria-describedby` to its `<id>-description`) unless
     * `describedBy` names other content.
     */
    description?: string;
    /**
     * Id of the element whose text is the dialog's accessible description, in
     * place of `description`, such as app-owned summary copy in `main`.
     */
    describedBy?: string;
    /** Groups after the title in the work area's toolbar. */
    leading?: KerfUiContent;
    /** Header controls before the close control, such as a `ToolbarControlGroup`. */
    actions?: KerfUiContent;
    /** The work area. */
    main: KerfUiContent;
    /** Fixed content over the work area's bottom toolbar, such as a status line. */
    mainFooter?: KerfUiContent;
    /** The work area's bottom toolbar, usually the dialog's buttons. */
    mainBottomToolbar?: WorkbenchMainBottomToolbar;
    /**
     * Side rails with their own toolbars. On compact devices each presents as
     * an overlay over the work area; the app starts it collapsed and its
     * `toolbar.toggle` shows it.
     */
    leftRail?: WorkbenchPanel;
    rightRail?: WorkbenchPanel;
    /** A bottom drawer under the work area. */
    bottomDrawer?: WorkbenchPanel;
    /**
     * Fill the screen with the rails as overlays: derive from
     * `deviceClass().value.compact`.
     */
    compact?: boolean;
    /**
     * Render in flow and always shown (DialogSurface `presentation="embedded"`)
     * instead of as a modal, for a catalog, an inline preview, or a document. It
     * keeps its `height`; `openDialog` and `closeDialog` leave it alone.
     */
    embedded?: boolean;
    /** The close control's accessible name (default `Close`). */
    closeLabel?: string;
    /** Close on a press on the backdrop; otherwise the panel pulses. */
    lightDismiss?: boolean;
    /** Roomy preferred width preset (default `large`). */
    size?: DialogSurfaceSize;
    /** Roomy preferred width; takes precedence over `size`. */
    preferredWidth?: CssLength;
    /** Roomy definite height (default 560px), bounded by the viewport. */
    height?: DialogSurfaceHeight;
    /** Roomy height cap in place of a definite height. */
    maxHeight?: DialogSurfaceMaxHeight;
    /** Roomy edge clearance from the viewport. */
    viewportGutter?: CssLength;
    /** Minimum work-area width beside inline rails, in px (Workbench default 320). */
    mainMinSize?: number;
    rootAttributes?: WorkbenchDialogRootAttributes;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A workbench dialog: a modal whose body is a `Workbench`. The work area's
 * toolbar carries the dialog's primary title, its actions, and the close
 * control; side rails keep their own toolbars and run the dialog's full
 * height. On compact devices it fills the screen and its rails become
 * overlays over the work area, shown by their toolbar toggles, so the work
 * area keeps its width. Open it with `openDialog()`; the app owns each
 * rail's `collapsed` state, and `wireWorkbench` closes an overlay rail on
 * Escape or a press outside it before the dialog sees the Escape. Built from
 * `DialogSurface` and `Workbench`.
 */
declare function WorkbenchDialog({ id, label, title, description, describedBy, leading, actions, main, mainFooter, mainBottomToolbar, leftRail, rightRail, bottomDrawer, compact, embedded, closeLabel, lightDismiss, size, preferredWidth, height, maxHeight, viewportGutter, mainMinSize, rootAttributes, className, slot, }: WorkbenchDialogProps): kerfjs.SafeHtml;

export { WorkbenchDialog, type WorkbenchDialogProps, type WorkbenchDialogRootAttributes };
```

## `@kerfjs/ui/text`

```ts
import * as kerfjs from 'kerfjs';
import { SafeHtml } from 'kerfjs';
import { KerfBaseAttrs } from 'kerfjs/jsx-runtime';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { S as Sides } from './sides-BPSWde0A.js';
import { CssForegroundColor } from './css-values.js';
import { M as MiddleTruncateKeep, a as MiddleTruncatePriority } from './split-middle-BNI0Rni-.js';

type FieldLabelProps = Omit<KerfBaseAttrs, 'children' | 'class' | 'className' | 'id'> & {
    children: string;
    /**
     * The label's id: what a group's `labelledBy` (a ChoiceChips or a preview
     * group's `aria-labelledby`) names, so the label is that group's name.
     */
    id?: string;
    class?: string;
    className?: string;
};
/** Visible field heading for a read-only preview; use its id with aria-labelledby on the preview group. */
declare function FieldLabel({ children, id, class: classValue, className, ...attributes }: FieldLabelProps): kerfjs.SafeHtml;

type TextVariant = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span';
type TextTone = 'default' | 'quiet' | 'danger';
/** `strong` marks the text as important with a `<strong>` element. */
type TextWeight = 'regular' | 'strong';
/**
 * `compact` (xs), `default` (the element's own size), `medium` (the 16px
 * body size, for a heading such as an in-list group title), `large`, or
 * `xlarge`.
 */
type TextSize = 'compact' | 'default' | 'medium' | 'large' | 'xlarge';
type TextFont = 'default' | 'monospace';
type TextBorder = 'transparent' | 'none';
type TextLineHeight = 'default' | 'tight';
type TextWrap = 'normal' | 'anywhere' | 'nowrap' | 'truncate';
/** Inline alignment of the text's lines, in logical (writing-direction) terms. */
type TextAlign = 'start' | 'center' | 'end';
/**
 * Where `wrap="truncate"` places its ellipsis: `end` (default) keeps the
 * start, `start` keeps the tail (branch names, the end of an identifier), and
 * `middle` keeps both the start and a suffix (file paths).
 */
type TextTruncate = 'end' | 'middle' | 'start';
/**
 * The suffix `truncate="middle"` selects: a number of trailing
 * characters, or `segment` for the last path segment with its separator.
 */
type TextTruncateKeep = MiddleTruncateKeep;
/** Which part wins in a narrow middle-truncated box; defaults to `head`. */
type TextTruncatePriority = MiddleTruncatePriority;
type TextContent = KerfUiContent | string | number | readonly TextContent[];
type TextCommonProps = Omit<KerfBaseAttrs, 'children' | 'class' | 'className' | 'id' | 'lang'> & {
    /**
     * The element's id, for a link or `aria-*` reference to target (a
     * `ListItemLink href="#…"` destination, for example).
     */
    id?: string;
    /** The text's language (`lang`), when it differs from the page's (KF-AC7AFR). */
    lang?: string;
    /**
     * An accessible name for the element (`aria-label`), such as a named
     * example paragraph (KF-AC7AFR). Visible text names most Text already.
     */
    ariaLabel?: string;
    /** Native heading, paragraph, or inline span element to render. Defaults to `p`. */
    variant?: TextVariant;
    /** Semantic foreground treatment. Defaults to the inherited foreground. */
    tone?: TextTone;
    /**
     * `strong` wraps the text in `<strong>`, for a title or key phrase that
     * matters more than its neighbors. Defaults to `regular`.
     */
    weight?: TextWeight;
    /** Foreground color; overrides tone when supplied, or inherits when omitted. */
    color?: CssForegroundColor;
    /** Text sizing independent of the native semantic element. */
    size?: TextSize;
    /** Font family independent of the native semantic element. */
    font?: TextFont;
    /** Transparent alignment border or no border when embedded in owner chrome. */
    border?: TextBorder;
    /** Add the shared control gutter outside selected physical edges. */
    controlMargins?: Sides;
    /** Remove the block variant's item padding and border in compact content. */
    flush?: boolean;
    /** Use compact leading for short dialog or metadata copy. */
    lineHeight?: TextLineHeight;
    /** Inline alignment of the lines (default `start`), for centered status copy. */
    align?: TextAlign;
    /**
     * Announce changes to this text as a live region (`aria-live`), for a
     * status or result readout that updates without moving focus.
     */
    live?: 'polite' | 'assertive';
    /** Application `data-*` metadata (test hooks, row keys); Text's own stay protected. */
    rootAttributes?: RootDataAttributes;
    children: TextContent;
    class?: string;
    className?: string;
};
type TextProps = TextCommonProps & ({
    /** Wrap normally or break long unbroken strings. Defaults to normal. */
    wrap?: 'normal' | 'anywhere';
    /** Cap wrapped text to this positive number of lines. */
    maxLines?: number;
    truncate?: never;
    truncateKeep?: never;
    truncatePriority?: never;
} | {
    /** Keep one line without an ellipsis. */
    wrap: 'nowrap';
    maxLines?: never;
    truncate?: never;
    truncateKeep?: never;
    truncatePriority?: never;
} | {
    /** Keep one line with an ellipsis. */
    wrap: 'truncate';
    maxLines?: never;
    /**
     * Where the ellipsis goes (default `end`). `start` and `middle` are
     * for left-to-right identifiers and paths, and `middle` requires
     * string or number children so it can split them.
     */
    truncate?: TextTruncate;
    /**
     * The suffix `truncate="middle"` keeps (default `segment`: the last
     * path segment, or the last 10 characters when there is no `/` or
     * `\\` separator).
     */
    truncateKeep?: TextTruncateKeep;
    /**
     * Narrow-box policy for `truncate="middle"`: `head` (default)
     * reserves a head sliver and ellipsizes the suffix; `suffix` keeps
     * the suffix whole while the head shrinks to an ellipsis or nothing.
     */
    truncatePriority?: TextTruncatePriority;
});
/**
 * Semantic heading, paragraph, or inline text. Block variants use the standard
 * content-item padding; `span` adds no box geometry.
 * All ordinary native heading/paragraph attributes pass through to the element.
 */
declare function Text({ variant: Variant, tone, weight, color, size, font, border, flush, controlMargins, lineHeight, align, live, ariaLabel, rootAttributes, wrap, maxLines, truncate, truncateKeep, truncatePriority, children, class: classValue, className, style, ...attributes }: TextProps): SafeHtml;

interface MarkProps {
    /** Matched content; inherits the surrounding font, including code typography. */
    children: SafeHtml | string | number;
    /** Emphasize the active result among otherwise quiet matches. */
    current?: boolean;
}
/** A native text highlight for find-in-content results. */
declare function Mark({ children, current }: MarkProps): SafeHtml;

export { FieldLabel, type FieldLabelProps, Mark, type MarkProps, Sides, Text, type TextAlign, type TextBorder, type TextContent, type TextFont, type TextLineHeight, type TextProps, type TextSize, type TextTone, type TextTruncate, type TextTruncateKeep, type TextTruncatePriority, type TextVariant, type TextWeight, type TextWrap };
```

## `@kerfjs/ui/editor-frame`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { CssLength } from './css-values.js';

type EditorFrameMode = 'source' | 'preview';
type EditorFrameAppearance = 'framed' | 'embedded';
type EditorFrameSourceResize = 'none' | 'vertical' | 'fine-pointer';
type EditorFrameSourceFont = 'inherit' | 'monospace';
type EditorFrameInset = 'none' | 'comfortable' | /** @deprecated Use comfortable. */ 'padded' | /** @deprecated Use none. */ 'flush';
interface EditorFrameProps {
    /** A Toolbar or other fixed controls above the writing surface. */
    toolbar?: KerfUiContent;
    /** A native textarea in source mode, or rendered content in preview mode. */
    children: KerfUiContent;
    mode: EditorFrameMode;
    /** Framed fixed-height card (default) or unframed content within a host. */
    appearance?: EditorFrameAppearance;
    /** Remove the writing surface inset when the host owns the text column. */
    inset?: EditorFrameInset;
    /** Fill the viewport inset as a raised editor overlay. */
    expanded?: boolean;
    /** Framed block size; defaults to 320px. Ignored while expanded or embedded. */
    height?: CssLength;
    /** Maximum framed inline size; defaults to 672px. */
    maxWidth?: CssLength;
    /** Embedded source height restored by the app. */
    sourceHeight?: CssLength;
    /** Let an embedded native textarea grow with its content. */
    sourceAutosize?: boolean;
    /** Native grip policy for embedded source. Omit to use the sizing mode's default. */
    sourceResize?: EditorFrameSourceResize;
    /** Font family for the native source field. Defaults to inherit. */
    sourceFont?: EditorFrameSourceFont;
    /** Source text size before the 16px minimum on coarse pointers. */
    sourceFontSize?: CssLength;
    /** Name a distinct editor region for assistive technology. */
    label?: string;
    /** App-owned root identity for delegation or a stable morph key. */
    rootAttributes?: Readonly<Record<`data-${string}`, string | undefined>>;
    slot?: string;
}
/**
 * A fixed toolbar over one writing surface. Source mode gives a native
 * textarea the scrollport; preview mode scrolls the surface around rendered
 * content. The app owns editing, draft restoration, and preview actions.
 */
declare function EditorFrame({ toolbar, children, mode, appearance, inset, expanded, height, maxWidth, sourceHeight, sourceAutosize, sourceResize, sourceFont, sourceFontSize, label, rootAttributes, slot, }: EditorFrameProps): kerfjs.SafeHtml;

export { EditorFrame, type EditorFrameAppearance, type EditorFrameInset, type EditorFrameMode, type EditorFrameProps, type EditorFrameSourceFont, type EditorFrameSourceResize };
```

## `@kerfjs/ui/value-preview`

```ts
import * as kerfjs from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength } from './css-values.js';

interface ValuePreviewProps {
    /** Accessible name for the keyboard-scrollable value. */
    label: string;
    /** Literal plain-text value, including newlines and long unbroken text. */
    value: string;
    /** Minimum height; defaults to 48px. */
    minHeight?: CssLength;
    /** Maximum height before the value scrolls; defaults to 96px. */
    maxHeight?: CssLength;
    id?: string;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/** Read-only, bounded multiline text for a containing surface such as SunkenPanel. */
declare function ValuePreview({ label, value, minHeight, maxHeight, id, className, slot, rootAttributes, }: ValuePreviewProps): kerfjs.SafeHtml;

export { ValuePreview, type ValuePreviewProps };
```

## `@kerfjs/ui/framed-list`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';

/** The frame's fill: the lowered surface (as `ValueTable`), or the page surface. */
type FramedListSurface = 'lowered' | 'base';
type FramedListRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-surface'?: never;
}>;
type FramedListRowRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-highlighted'?: never;
    'data-item-id'?: never;
    'data-dragging'?: never;
    'data-drop-position'?: never;
}>;
interface FramedListProps {
    /** `FramedListRow` children. */
    children: KerfUiContent;
    /** Accessible name for the list, when no heading names it. */
    label?: string;
    /** Frame fill; defaults to `lowered`, matching `ValueTable`. */
    surface?: FramedListSurface;
    id?: string;
    className?: string;
    /** Safe `data-*` metadata; FramedList-owned markers stay protected. */
    rootAttributes?: FramedListRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
interface FramedListRowProps {
    /** Arbitrary row content: a `Row` of copy and controls, a keycap, … */
    children: KerfUiContent;
    /** Tint the row (the row being edited or the current item). */
    highlighted?: boolean;
    /** Stable identity used by wireListReorder. */
    itemId?: string;
    /** Enable pointer reorder and Alt+Shift+ArrowUp/ArrowDown from row focus. */
    draggable?: boolean;
    dragging?: boolean;
    dropPosition?: 'before' | 'after';
    id?: string;
    className?: string;
    /** Safe `data-*` metadata; FramedListRow-owned markers stay protected. */
    rootAttributes?: FramedListRowRootAttributes;
}
/**
 * An inset-grouped list (the settings-list pattern): one rounded, bordered
 * frame with 1px dividers between rows of arbitrary content. `ValueTable` is
 * the same frame for label/value facts; this one takes any row content.
 *
 * @deprecated KF-CQYM8J: use `List presentation="grouped"` with `ListItem`
 * and `ListActionRow` rows. A static `ListItem` takes a `trailing` control
 * (a `Switch` with `labelPlacement="hidden"` when the row shows its label).
 */
declare function FramedList({ children, label, surface, id, className, rootAttributes, slot, }: FramedListProps): kerfjs.SafeHtml;
/**
 * One row of a `FramedList`; it owns the row inset and the divider above it.
 *
 * @deprecated KF-CQYM8J: use a `ListItem` or `ListActionRow` in a
 * `List presentation="grouped"`; a static `ListItem` takes `draggable` with
 * `itemId` and `highlighted` (KF-JN5PSE).
 */
declare function FramedListRow({ children, highlighted, itemId, draggable, dragging, dropPosition, id, className, rootAttributes, }: FramedListRowProps): kerfjs.SafeHtml;

export { FramedList, type FramedListProps, FramedListRow, type FramedListRowProps, type FramedListSurface };
```

## `@kerfjs/ui/tree-list`

```ts
import * as kerfjs from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { T as TreeListNode } from './tree-rows-DIQgpe2N.js';
export { a as TreeListRow, i as isExpandable, m as moveTreeListNode, t as treeListPath, b as treeListRows } from './tree-rows-DIQgpe2N.js';
import './semantic-content-BbzjvSu9.js';
import './list-action-row.js';
import './list-icon-tile-B8dr97OW.js';
import './css-values.js';
import './popup-menu-KXD9MQr3.js';

interface TreeListProps {
    /** Identifies the tree for `wireTreeList` and in tests. */
    id: string;
    /** The tree's accessible name, such as "Document outline". */
    label: string;
    /** The hierarchy. The application owns it. */
    nodes: readonly TreeListNode[];
    /** Ids of the expanded nodes. The application owns this state. */
    expanded: ReadonlySet<string> | readonly string[];
    /**
     * Reuse unchanged rows through native keyed reconciliation. Keep node objects
     * immutable and stable. Use only outside an enclosing each() row render.
     * Default false preserves ordinary markup composition, including nested lists.
     */
    keyedRows?: boolean;
    /** The selected node's id, or an array of ids in multiple-selection mode. */
    selected?: string | readonly string[];
    /** Multiple selection opts into controlled pointer and keyboard gestures. */
    selectionMode?: 'single' | 'multiple';
    /** The app-owned anchor for the next Shift range in multiple-selection mode. */
    selectionAnchor?: string;
    /** Delegated action for choosing a row; the row's `data-item-id` names it. */
    action: string;
    /**
     * Delegated action for expanding or collapsing a row, from its disclosure
     * arrow or the keyboard (Right and Left). Flip the id in `expanded`.
     */
    toggleAction: string;
    /** Row density: `default` (44px rows) or `compact` (36px). */
    density?: 'default' | 'compact' | /** @deprecated Use default. */ 'standard';
    className?: string;
    /** Safe `data-*` metadata for the tree element. */
    rootAttributes?: RootDataAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A hierarchical list: ListItem rows indented by depth, with a disclosure
 * arrow on each row that has children. The tree is an ARIA `tree` of flat
 * `treeitem` rows; the application owns the nodes, which are expanded, and
 * which is selected, and handles `action` and `toggleAction`. Wire keyboard
 * navigation with `wireTreeList`.
 */
declare function TreeList({ id, label, nodes, expanded, selected, selectionMode, selectionAnchor, action, toggleAction, density, keyedRows, className, rootAttributes, slot, }: TreeListProps): kerfjs.SafeHtml;

export { TreeList, TreeListNode, type TreeListProps };
```

## `@kerfjs/ui/column-explorer`

```ts
import { SafeHtml } from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength } from './css-values.js';
import { T as TreeListNode } from './tree-rows-DIQgpe2N.js';
import './semantic-content-BbzjvSu9.js';
import './list-action-row.js';
import './list-icon-tile-B8dr97OW.js';
import './popup-menu-KXD9MQr3.js';

/** One column: the children of the node chosen in the column before it. */
interface ExplorerColumn {
    /** 0 for the top level. */
    readonly level: number;
    /** The node whose children this column lists, or undefined at the top. */
    readonly parent?: TreeListNode;
    readonly nodes: readonly TreeListNode[];
    /** The id chosen in this column, when the path reaches it. */
    readonly chosen?: string;
}
/**
 * The columns for `path` (ids from the top level down): the top level, then
 * the children of each chosen node that can expand. A path id that is not a
 * child of the column before it ends the walk there.
 */
declare function explorerColumns(nodes: readonly TreeListNode[], path: readonly string[]): ExplorerColumn[];
/** The node at the end of `path`, when the whole path resolves. */
declare function explorerChosen(nodes: readonly TreeListNode[], path: readonly string[]): TreeListNode | undefined;

interface ColumnExplorerProps {
    /** Identifies the explorer for `wireColumnExplorer` and in tests. */
    id: string;
    /** The explorer's accessible name, such as "Files". */
    label: string;
    /** The hierarchy, as TreeList's nodes. The application owns it. */
    nodes: readonly TreeListNode[];
    /**
     * The chosen ids from the top level down, one per column. The application
     * owns it: set it to `treeListPath(nodes, id)` when `action` reports a row.
     */
    path: readonly string[];
    /** Delegated action for choosing a row; the row's `data-item-id` names it. */
    action: string;
    /**
     * Content for a last column when the chosen node is a leaf, such as a
     * file's details.
     */
    preview?: SafeHtml;
    /** ColumnTrack's layout: `scroll` (default) or `paged` for a phone. */
    layout?: 'scroll' | 'paged';
    /** ColumnTrack inline clearance; none clips columns at the explorer edges. */
    inset?: 'default' | 'none';
    /** Each column's minimum width (ColumnTrack's default 250px). */
    minColumnWidth?: CssLength;
    /** How much of the next column a paged layout shows. */
    peek?: CssLength;
    /** Show a quiet parent heading in every column, starting with this root name. */
    rootHeading?: string;
    /** Row density: `default` or `compact`. */
    density?: 'default' | 'compact' | /** @deprecated Use default. */ 'standard';
    className?: string;
    /** Safe `data-*` metadata for the explorer element. */
    rootAttributes?: RootDataAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A macOS-style column explorer for a hierarchy: one column per level in a
 * ColumnTrack, where choosing a row with children opens the next column of
 * its children. The application owns the nodes and the chosen path and
 * handles `action`; wire the keyboard with `wireColumnExplorer`.
 */
declare function ColumnExplorer({ id, label, nodes, path, action, preview, layout, inset, minColumnWidth, peek, rootHeading, density, className, rootAttributes, slot, }: ColumnExplorerProps): SafeHtml;

export { ColumnExplorer, type ColumnExplorerProps, type ExplorerColumn, explorerChosen, explorerColumns };
```

## `@kerfjs/ui/summary-row`

```ts
import { SafeHtml } from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { S as SemanticTone } from './semantic-tone-CdW013KF.js';

/** `row` for a list section; `card` for a board column. */
type SummaryRowPresentation = 'row' | 'card';
/** A row's place in a rounded list section, so its corners match. */
type SummaryRowListEdge = 'start' | 'end' | 'only';
/** Draw selection on the row, or let a selected group carry the highlight. */
type SummaryRowSelectionPresentation = 'row' | 'group';
type SummaryRowRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-presentation'?: never;
    'data-list-edge'?: never;
    'data-rail'?: never;
    'data-selected'?: never;
    'data-selection-presentation'?: never;
    'data-dimmed'?: never;
}>;
interface SummaryRowBaseProps {
    /** The identity line: an identifier, inline status glyphs, and the title. */
    title: KerfUiContent;
    /** Optional leading glyph, such as a category icon. */
    leading?: SafeHtml;
    /** Quiet text at the end of the title line, such as a relative time. */
    trailingMeta?: string | SafeHtml;
    /** A wrapping line of badges, chips, and quiet text below the title. */
    metadata?: KerfUiContent;
    /** `row` (default) or `card`. */
    presentation?: SummaryRowPresentation;
    /** Title lines before clipping; default 2 for a row and 4 for a card. */
    titleLines?: number;
    /** A leading state rail in a semantic tone (Up Next, blocked, …). */
    rail?: SemanticTone;
    /** Selected state, exposed as `aria-selected` for an option. */
    selected?: boolean;
    /** Use `group` when the surrounding group draws the selection highlight. */
    selectionPresentation?: SummaryRowSelectionPresentation;
    /** Dim a finished or cut item; hover and selection restore it. */
    dimmed?: boolean;
    /** Round the corners that meet a rounded list section's edge. */
    listEdge?: SummaryRowListEdge;
    /** Skip rendering while off screen in long lists (`content-visibility`). */
    deferRendering?: boolean;
    id?: string;
    className?: string;
    /** Safe `data-*` identity (an item id or delegated action) on the root. */
    rootAttributes?: SummaryRowRootAttributes;
}
type SummaryRowProps = SummaryRowBaseProps & ({
    /** Selectable option, the default; place it in a labeled listbox. */
    semanticRole?: 'option';
    /**
     * The delegated action this option fires when chosen (rendered as
     * `data-action`, as on ContentItem and ListItem), so a view
     * document can name it. It takes precedence over a `data-action`
     * in `rootAttributes`.
     */
    action?: string;
    /** Native HTML drag source on this option root, in row or card form. */
    draggable?: boolean;
    /** Accessible name when the visible content is not a good one. */
    ariaLabel?: string;
} | {
    /** Static labeled group; nested actions own focus and activation. */
    semanticRole: 'group';
    draggable?: never;
    action?: never;
    ariaLabel: string;
});
/**
 * A list row or board card with a clamped identity line, metadata, and state
 * rail. The default is a focusable `role="option"` for a labeled listbox;
 * `semanticRole="group"` gives a static labeled row for nested actions.
 */
declare function SummaryRow({ title, leading, trailingMeta, metadata, presentation, titleLines, rail, selected, selectionPresentation, dimmed, listEdge, deferRendering, semanticRole, draggable, action, ariaLabel, id, className, rootAttributes, }: SummaryRowProps): SafeHtml;

export { SummaryRow, type SummaryRowListEdge, type SummaryRowPresentation, type SummaryRowProps, type SummaryRowSelectionPresentation };
```

## `@kerfjs/ui/row`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { S as StructuralRootAttributes } from './extension-attributes-CnqvBmj3.js';
import { H as HorizontalAlignment, V as VerticalAlignment } from './flex-alignment-4ms8ZbV8.js';
import { S as Sides } from './sides-BPSWde0A.js';
import { UiGap, CssFlexKeyword, CssFlex } from './css-values.js';
export { CssLength, UiGapValue, UiSpaceName } from './css-values.js';

/**
 * Align control boxes in Rows that use `vAlign="control"`. Wire once on the
 * containing form or layout and dispose with it. A direct child's own box is
 * used unless a direct descendant carries `data-row-control`, as in Select
 * and TextField.
 */
declare function wireRowControlAlignment(root: HTMLElement): () => void;

type RowRootAttributes = StructuralRootAttributes & Readonly<{
    'data-component'?: never;
    'data-h-align'?: never;
    'data-v-align'?: never;
    'data-flex'?: never;
    'data-fill'?: never;
    'data-wrap'?: never;
    'data-text-insets'?: never;
    'data-control-insets'?: never;
}>;
interface RowProps {
    children?: KerfUiContent;
    /** Horizontal distribution. Defaults to left. */
    hAlign?: HorizontalAlignment;
    /**
     * Vertical alignment and wrapped-line distribution. Defaults to full.
     * `control` aligns the centers of control boxes on each flex line.
     * Use it with `wireRowControlAlignment` from `@kerfjs/ui/row`.
     */
    vAlign?: VerticalAlignment | 'control';
    /** One spacing value or separate column and row values. Defaults to xs. */
    gap?: UiGap;
    /** Allow this row to grow/shrink, use a keyword, or supply a typed CSS flex shorthand. */
    flex?: boolean | CssFlexKeyword | CssFlex;
    /**
     * Fill the height of a parent with a definite height, such as an app root or
     * a fixed-height frame, when this row is that parent's layout root. Inside a
     * flex layout use `flex` instead. Defaults to false.
     */
    fill?: boolean;
    /** Allow children to wrap onto additional lines. */
    wrap?: boolean;
    /** Physical sides that receive the standard 17px text inset. */
    textInsets?: Sides;
    /** Physical sides that receive the standard 8px control inset. Text insets win on overlap. */
    controlInsets?: Sides;
    className?: string;
    /**
     * Name the row as a group (`role="group"` with this `aria-label`), for a
     * set of related controls such as filter suggestions.
     */
    ariaLabel?: string;
    /**
     * Safe `data-*`, `aria-*`, and structural `role` metadata (a named
     * `region`, a `group`); Row-owned structural attributes remain protected.
     */
    rootAttributes?: RowRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/** A horizontal flex row with explicit physical-axis alignment and spacing. */
declare function Row({ children, hAlign, vAlign, gap, flex, fill, wrap, textInsets, controlInsets, className, ariaLabel, rootAttributes, slot, }: RowProps): kerfjs.SafeHtml;

export { CssFlex, CssFlexKeyword, HorizontalAlignment, Row, type RowProps, Sides, UiGap, VerticalAlignment, wireRowControlAlignment };
```

## `@kerfjs/ui/grid`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { S as Sides } from './sides-BPSWde0A.js';
import { UiGap, CssFlexKeyword, CssFlex, CssLength } from './css-values.js';
export { UiGapValue, UiSpaceName } from './css-values.js';

type GridRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-columns'?: never;
    'data-min-column-width'?: never;
    'data-auto-fill'?: never;
    'data-flex'?: never;
    'data-fill'?: never;
    'data-text-insets'?: never;
    'data-control-insets'?: never;
}>;
interface GridCommonProps {
    children?: KerfUiContent;
    /** Make this a labeled multi-select grid for `ContentItem selectionMode="multiple"` tiles. */
    selectionMode?: 'multiple';
    /** Accessible name for the multi-select grid. */
    ariaLabel?: string;
    /** One spacing value or separate column and row values. Defaults to xs. */
    gap?: UiGap;
    /** Allow this grid to grow/shrink, use a keyword, or supply a typed CSS flex shorthand. */
    flex?: boolean | CssFlexKeyword | CssFlex;
    /**
     * Fill the height of a parent with a definite height, such as an app root or
     * a fixed-height frame, when this grid is that parent's layout root. Inside a
     * flex layout use `flex` instead. Defaults to false.
     */
    fill?: boolean;
    /** Physical sides that receive the standard 17px text inset. */
    textInsets?: Sides;
    /** Physical sides that receive the standard 8px control inset. Text insets win on overlap. */
    controlInsets?: Sides;
    className?: string;
    /** Safe `data-*` metadata; Grid-owned structural attributes remain protected. */
    rootAttributes?: GridRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
type GridProps = GridCommonProps & ({
    /** Number of equal-width columns. Must be a positive safe integer. */
    columns: number;
    minColumnWidth?: never;
    autoFill?: never;
} | {
    columns?: never;
    /** Fit equal columns of at least this width; collapse as the container narrows. */
    minColumnWidth: CssLength;
    /** Keep empty tracks instead of stretching a sparse row. Defaults to false. */
    autoFill?: boolean;
});
/** Render equal tracks with a fixed count or a responsive minimum width. */
declare function Grid({ children, selectionMode, ariaLabel, columns, minColumnWidth, autoFill, gap, flex, fill, textInsets, controlInsets, className, rootAttributes, slot, }: GridProps): kerfjs.SafeHtml;

export { CssFlex, CssFlexKeyword, CssLength, Grid, type GridProps, Sides, UiGap };
```

## `@kerfjs/ui/column-track`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { S as StructuralRootAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength } from './css-values.js';

/** `scroll` keeps equal min-width columns; `paged` shows one near-full-width column per page. */
type ColumnTrackLayout = 'scroll' | 'paged';
/**
 * Where the track opens: its first column (default), its far `end`, or the
 * column whose `data-column-id` is `column`.
 */
type ColumnTrackStart = 'start' | 'end' | Readonly<{
    column: string;
}>;
type ColumnTrackRootAttributes = StructuralRootAttributes & Readonly<{
    'data-component'?: never;
    'data-layout'?: never;
    'data-start'?: never;
    'data-start-column'?: never;
}>;
interface ColumnTrackProps {
    /** The columns, in order; each owns its own inset and scrolling. */
    children: KerfUiContent;
    /**
     * `scroll` (default): equal columns that never shrink below
     * `minColumnWidth`, so a narrow track scrolls sideways instead of crushing
     * them. `paged`: each column is nearly the visible width, the next one peeks
     * in, and scrolling snaps to column starts.
     */
    layout?: ColumnTrackLayout;
    /** Inline edge clearance: default uses the layout margin; none clips columns at the track edges. */
    inset?: 'default' | 'none';
    /**
     * Where the track opens: `start` (default, the first column), `end` (a
     * board whose newest column is last), or `{ column }`, the column whose
     * `data-column-id` matches (a paged phone board opening on its current
     * column). It applies when the track first renders and whenever its
     * column ids change, and holds across width changes until the person
     * scrolls the track. Requires `wireColumnTracks`.
     */
    start?: ColumnTrackStart;
    /** Narrowest a `scroll` column gets before the track scrolls; default 250px. */
    minColumnWidth?: CssLength;
    /** How much of the next column a `paged` track shows; default 24px. */
    peek?: CssLength;
    /**
     * Name the track (a board) for assistive technology: the scroller becomes
     * a `role="region"` landmark with this `aria-label`. Name each column with
     * `List landmark="region"` and its own `ariaLabel`.
     */
    ariaLabel?: string;
    id?: string;
    className?: string;
    /**
     * Safe `data-*`, `aria-*`, and structural `role` metadata on the scroller;
     * with `ariaLabel` the track owns its role and name.
     */
    rootAttributes?: ColumnTrackRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A horizontal track of columns (a kanban board): the track is the sideways
 * scroll owner and fills its parent's height; columns sit flush and own their
 * insets and vertical scrolling. Kerf owns the overflow, the paged snapping,
 * and reduced motion.
 */
declare function ColumnTrack({ children, layout, inset, start, minColumnWidth, peek, ariaLabel, id, className, rootAttributes, slot, }: ColumnTrackProps): kerfjs.SafeHtml;

export { ColumnTrack, type ColumnTrackLayout, type ColumnTrackProps, type ColumnTrackStart };
```

## `@kerfjs/ui/content-swap`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

type ContentSwapSide = 'a' | 'b';
type ContentSwapTransition = 'none' | 'crossfade' | 'push';
/** `forward` pushes the incoming side in from the inline end; `backward` from the start. */
type ContentSwapDirection = 'forward' | 'backward';
interface ContentSwapProps {
    /** Which side is shown. Changing it runs the transition. */
    active: ContentSwapSide;
    a: KerfUiContent;
    b: KerfUiContent;
    /** `push` (default) slides the sides, `crossfade` fades them, `none` swaps instantly. */
    transition?: ContentSwapTransition;
    /** Push direction; mirrors in right-to-left documents. Default `forward`. */
    direction?: ContentSwapDirection;
    /** Accessible name; when set, the swap is a named region. */
    label?: string;
    /** Span the full width of its slot (a dialog label or footer) instead of its content. */
    fill?: boolean;
    className?: string;
    /** Native named-slot assignment, such as a dialog's `label` or `footer`. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * Two content sides sharing one cell (a dialog body that steps to a second
 * page, a footer whose actions change), with the swap animated in place.
 * Kerf owns the motion, the reduced-motion fallback, and the inactive side's
 * `inert`/`aria-hidden`. Use `NavStack` for full views with their own
 * toolbars.
 */
declare function ContentSwap({ active, a, b, transition, direction, label, fill, className, slot, rootAttributes, }: ContentSwapProps): kerfjs.SafeHtml;

export { ContentSwap, type ContentSwapDirection, type ContentSwapProps, type ContentSwapSide, type ContentSwapTransition };
```

## `@kerfjs/ui/sized-region`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { CssLength } from './css-values.js';

interface SizedRegionProps {
    /**
     * The region's height: a typed `CssLength`, or `'fill'` to take the height
     * its parent gives it (the rest of a flex column such as a Pane's content,
     * or all of a parent with a definite height). Defaults to `'fill'`. Inside
     * a parent that sizes to its content, `'fill'` has nothing to take, so
     * give the region a `minHeight` or a length.
     */
    height?: CssLength | 'fill';
    /**
     * The least height, a typed `CssLength`. Unlike `min-height` on an
     * ordinary box, it gives the content a usable height on its own, even in
     * a parent that sizes to its content.
     */
    minHeight?: CssLength;
    /** The greatest height, a typed `CssLength`. */
    maxHeight?: CssLength;
    /**
     * One piece of content that fills the region: a whole-screen layout
     * (TabNavigator, NavStack, SplitView, Workbench) or another component
     * that fills its parent's height.
     */
    children?: KerfUiContent;
    id?: string;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * Gives content that cannot size itself a definite height: a whole-screen
 * layout placed below an app's root, which otherwise collapses to its bar.
 * Not for sizing ordinary components; those size to their content.
 */
declare function SizedRegion({ height, minHeight, maxHeight, children, id, className, slot, rootAttributes, }: SizedRegionProps): kerfjs.SafeHtml;

export { CssLength, SizedRegion, type SizedRegionProps };
```

## `@kerfjs/ui/spacer`

```ts
import * as kerfjs from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { UiSpaceName, CssLength } from './css-values.js';

interface SpacerProps {
    /** Grow and shrink to fill the available space along a parent's flex axis. */
    flex?: boolean;
    /** A named UI spacing token or typed physical width. */
    width?: UiSpaceName | CssLength;
    /** A named UI spacing token or typed physical height. */
    height?: UiSpaceName | CssLength;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/** A decorative fixed-size or flexible gap for Row, List, and other flex layouts. */
declare function Spacer({ flex, width, height, className, slot, rootAttributes, }: SpacerProps): kerfjs.SafeHtml;

export { CssLength, Spacer, type SpacerProps, UiSpaceName };
```

## `@kerfjs/ui/selection`

```ts
/**
 * What a pointer or key activation does to a multi-selection:
 * - `replace`: select only the target (a plain click or Enter);
 * - `toggle`: add or remove the target, keeping the rest (Cmd on Apple
 *   platforms, Ctrl elsewhere);
 * - `extend`: select the range from the anchor to the target (Shift).
 */
type SelectionGesture = 'replace' | 'toggle' | 'extend';
/** The modifier state of a `MouseEvent` or `KeyboardEvent`. */
interface SelectionModifiers {
    readonly shiftKey: boolean;
    readonly metaKey: boolean;
    readonly ctrlKey: boolean;
}
/** True on macOS, iOS, and iPadOS, where Cmd (not Ctrl) toggles one item. */
declare function isApplePlatform(navigatorLike?: Pick<Navigator, 'platform' | 'userAgent'> | undefined): boolean;
/**
 * Map an activation's modifiers to a {@link SelectionGesture}, normalized for
 * the host platform: Shift extends; Cmd on Apple platforms, Ctrl elsewhere,
 * toggles; anything else replaces.
 */
declare function selectionGesture(modifiers: SelectionModifiers, apple?: boolean): SelectionGesture;
interface ApplySelectionOptions<Id> {
    /** Every selectable id, in display order (leave out disabled items). */
    readonly items: readonly Id[];
    /** The current selection. */
    readonly selected: readonly Id[];
    /**
     * The last replaced or toggled item; a Shift range starts here. Without
     * one, the range starts at the first selected item, then at the target.
     */
    readonly anchor?: Id;
    /** The activated item. */
    readonly target: Id;
    readonly gesture: SelectionGesture;
}
interface SelectionResult<Id> {
    /** The new selection, in display order. */
    readonly selected: Id[];
    /** The anchor for the next Shift range. */
    readonly anchor: Id;
}
/**
 * Apply one selection gesture to a multi-selection, the conventional desktop
 * list model: `replace` selects only the target, `toggle` flips it and keeps
 * the rest, and `extend` selects the range from the anchor (the first
 * selected item when there is none, else the target) to the target. The anchor moves to the target on
 * `replace` and `toggle` and stays put on `extend`, so successive Shift
 * activations pivot around one item. A target missing from `items` (such as a
 * disabled item) leaves the selection unchanged.
 */
declare function applySelection<Id>({ items, selected, anchor, target, gesture, }: ApplySelectionOptions<Id>): SelectionResult<Id>;

export { type ApplySelectionOptions, type SelectionGesture, type SelectionModifiers, type SelectionResult, applySelection, isApplePlatform, selectionGesture };
```

## `@kerfjs/ui/disclosure`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';

/**
 * The Disclosure's surface: `plain` (default) on the surrounding surface,
 * `framed` with the standard neutral border, `sunken` on the lowered,
 * textured work surface with a border, or `embedded` inside owner chrome such
 * as a `ContentItem`: no margin, border, or padding of its own and a compact
 * summary row, so the arrow sits on the owner's content inset.
 */
type DisclosureAppearance = 'plain' | 'framed' | 'sunken' | 'embedded';
/**
 * The summary scale: `default`, or `compact` for a small, quiet in-content
 * disclosure (a 14px arrow and the extra-small type), such as a note card's
 * secondary detail. The content inset follows the arrow width.
 */
type DisclosureSize = 'default' | 'compact';
/**
 * Application `data-*` identity on the `<details>` root, such as `data-key`;
 * the Disclosure's own configuration attributes stay protected.
 */
type DisclosureRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
interface DisclosureProps {
    /** The always-visible summary: a short title for the hidden content. */
    title: KerfUiContent | string;
    /** A quiet line after the title in the summary, such as a count. */
    detail?: KerfUiContent | string;
    /** The content shown while open. */
    children: KerfUiContent | string;
    /**
     * Render it open. The open state belongs to the native `<details>` once it
     * is on the page: a person toggles it, a re-render that passes `open` opens
     * it, and a re-render never closes it (kerf's morph leaves a `<details>`
     * element's live `open` alone). Close it from code with `element.open = false`.
     */
    open?: boolean;
    /**
     * An exclusive group: Disclosures sharing a `name` behave as an accordion,
     * where opening one closes the others (the native `<details name>`).
     */
    name?: string;
    /**
     * Surface treatment; defaults to `plain`. Use `embedded` only inside chrome
     * that already owns the content-item inset, such as a `ContentItem`, and
     * give it content that draws no inset of its own (`Text flush`).
     */
    appearance?: DisclosureAppearance;
    /**
     * Summary scale; defaults to `default`. `compact` draws a 14px arrow and the
     * extra-small type, and its content follows the narrower arrow. Pair it with
     * a quiet title (`Text tone="quiet"`) for a small gray disclosure.
     */
    size?: DisclosureSize;
    /**
     * A `data-action` value on the `<details>` root, for a delegated listener of
     * the native `toggle` event (it does not bubble: listen in the capture phase,
     * for example with `delegateCapture`). `event.newState` is `open` or `closed`.
     */
    toggleAction?: string;
    id?: string;
    rootAttributes?: DisclosureRootAttributes;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * Content a person shows and hides under a summary row: a native `<details>`
 * with a `<summary>` that carries a `DisclosureArrow` and the title, on the
 * shared content-item geometry (8px inline margin, a 1px border, 8px
 * padding, the rounded radius). `appearance="embedded"` drops that geometry
 * for a Disclosure inside owner chrome (a `ContentItem`) that already insets
 * it. Keyboard and screen-reader behavior is the
 * platform's: the summary is a button that Enter and Space toggle, and it
 * reports its expanded state. Disclosures sharing a `name` form an accordion.
 */
declare function Disclosure({ title, detail, children, open, name, appearance, size, toggleAction, id, rootAttributes, className, slot, }: DisclosureProps): kerfjs.SafeHtml;

export { Disclosure, type DisclosureAppearance, type DisclosureProps, type DisclosureRootAttributes, type DisclosureSize };
```

## `@kerfjs/ui/tab-panel`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

interface TabPanelProps {
    /** The panel's DOM id: the controlling `TabBarItem`'s `panelId`
     * (its `aria-controls`). */
    id: string;
    /** The DOM id of the tab that names this panel: the controlling
     * `TabBarItem`'s `tabId`, written as `aria-labelledby`. */
    tabId: string;
    /** Hide the panel while its tab is not selected. The application keeps
     * exactly one panel of a tab set visible, the selected tab's. */
    hidden?: boolean;
    /** The panel's content is still loading (`aria-busy`), as for a
     * `pending` `TabBarItem` whose panel shows placeholders. */
    busy?: boolean;
    /** The panel's content. */
    children?: KerfUiContent;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a test hook or a
     * row key; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * The application-owned panel a `TabBarItem` controls: a `tabpanel` region
 * named by its tab. It adds no inset, chrome, or layout of its own; the
 * content inside it owns those. Selection stays application state: render
 * every panel of a tab set and set `hidden` on all but the selected tab's.
 */
declare function TabPanel({ id, tabId, hidden, busy, children, className, slot, rootAttributes, }: TabPanelProps): kerfjs.SafeHtml;

export { TabPanel, type TabPanelProps };
```

## `@kerfjs/ui/paged-view`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

/** One page of a {@link PagedView}: its id, its name, and its content. */
interface PagedViewPage<Id extends string = string> {
    /** Stable page id: the controlled `page` value and the persisted choice. */
    id: Id;
    /** Short page name, spoken in the dot's name (see `pageLabel`) and shown as the dot's tooltip. */
    label: string;
    /** The page's content; it owns its own inset (a `ContentItem`, `List`, `ListInsetText`). */
    content: KerfUiContent;
}
interface PagedViewProps<Id extends string = string> {
    /** DOM id of the root; page and dot ids derive from it. */
    id: string;
    /** Accessible name of the page-dot tablist (for example "Sidebar pages"). */
    label: string;
    /** The pages, in order. With one page no dots render. */
    pages: readonly PagedViewPage<Id>[];
    /** The controlled current page id (the app owns it and may persist it). */
    page: NoInfer<Id>;
    /**
     * Accessible name of each page dot, for localization: `{index}` is the
     * 1-based page number, `{count}` the page count, and `{label}` the page's
     * label. Defaults to `Page {index} of {count}: {label}`.
     */
    pageLabel?: string;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a test hook or a
     * row key; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A region that pages horizontally between full-size panes, with compact
 * page dots floating in a pill at the bottom. Each pane fills the region and
 * scrolls vertically on its own, beneath the dots; swiping, trackpad
 * scrolling, the dots, and Left and Right on the dots change the page once
 * `wirePagedViews` is wired. The component owns the
 * geometry: put it directly in a Pane, sidebar, or SizedRegion, with no
 * wrapper padding.
 */
declare function PagedView<Id extends string>({ id, label, pages, page, pageLabel, className, slot, rootAttributes, }: PagedViewProps<Id>): kerfjs.SafeHtml;

export { PagedView, type PagedViewPage, type PagedViewProps };
```

## `@kerfjs/ui/form`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

interface FormProps {
    /** The form's id: a `Button` outside it names it with `form`, and the
     * application reads its fields with `new FormData(form)`. */
    id?: string;
    /** Native form `name`, for `document.forms` lookups. */
    name?: string;
    /**
     * Delegated `data-action` the application handles on `submit`, with
     * `delegateActions(root, 'submit', table)`. It is not the native `action`
     * URL: a Kerf UI Form never navigates (see `wireForms`).
     */
    action?: string;
    /** Id of a visible heading that names the form. A named form is a `form`
     * landmark; leave both names off for a form that needs no landmark. */
    labelledBy?: string;
    /** Accessible name when no visible heading names the form. */
    ariaLabel?: string;
    /** Id of the element whose text describes the form, such as a heading's
     * supporting line; rendered as `aria-describedby`. */
    describedBy?: string;
    /** Skip native constraint validation on submit, for a form whose
     * application validates its fields and shows their errors itself. */
    noValidate?: boolean;
    /** The fields, field groups, and actions the form holds. */
    children?: KerfUiContent;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A native form that groups fields so their values submit and read together.
 * It adds no inset, chrome, or layout of its own: its children lay out as
 * the parent's own. Submitting runs the application's `action` handler and,
 * with `wireForms`, never navigates the page.
 */
declare function Form({ id, name, action, labelledBy, ariaLabel, describedBy, noValidate, children, className, slot, rootAttributes, }: FormProps): kerfjs.SafeHtml;

export { Form, type FormProps };
```

## `@kerfjs/ui/wire-forms`

```ts
type Root = HTMLElement | Document;
/**
 * Keep every Kerf UI `Form` below root from navigating the page when it is
 * submitted, whether by a submit `Button` or by Enter in a field (implicit
 * submission). The `submit` event still reaches the application, which
 * handles it with `delegateActions(root, 'submit', table)` keyed on the
 * Form's `action`; native constraint validation still runs first unless the
 * Form sets `noValidate`. It listens in the capture phase, so a handler that
 * stops propagation cannot let a submission through. A native `<form>` that
 * is not a Kerf UI Form is left alone. Dispose with the owning application.
 */
declare function wireForms(root: Root): () => void;

export { wireForms };
```

## `@kerfjs/ui/wire-choice-chips`

```ts
/** The selected values of a `multiple: true` ChoiceChips group, in choice order. */
declare function readChoiceChips(group: Element): string[];
/**
 * Give every `multiple: true` ChoiceChips group under `root` its listbox
 * behavior: a click selects one chip, Cmd (Apple platforms) or Ctrl
 * (elsewhere) toggles one, and Shift extends a range from the last plain or
 * toggled chip. On the keyboard the group is one Tab stop: arrows, Home, and
 * End move the selection, Shift with them extends it, Cmd/Ctrl with them
 * moves focus alone, Space toggles the focused chip (Shift+Space extends to
 * it), and Cmd/Ctrl+A selects every chip. Disabled chips keep their state.
 * Each change updates `aria-selected` and the hidden form inputs, then fires
 * a bubbling `change` on the group, whose `data-action` is the group's
 * `action`; read the new set with `readChoiceChips`. In a one-row scrolling
 * group (`overflow: 'scroll'`) of any selection mode, it also keeps the
 * checked chip in view, scrolling only the group. Returns a disposer.
 */
declare function wireChoiceChips(root: HTMLElement | Document): () => void;

export { readChoiceChips, wireChoiceChips };
```

## `@kerfjs/ui/color-swatches`

```ts
import * as kerfjs from 'kerfjs';
import { CssColor } from './css-values.js';

/** `default` is a 24px swatch; `compact` is 20px. */
type ColorSwatchesSize = 'default' | 'compact';
/** One color in the palette. */
interface ColorSwatch {
    /** The submitted value, such as `#0a84ff` or `blue`. */
    value: string;
    /** The color's name: the swatch's accessible name and its hover hint. */
    label: string;
    /**
     * The swatch's paint: a `CssColor` from `uiColor()`, `colorVar()`, or
     * `fillColor()` (`@kerfjs/ui/css-values`), or `'transparent'` for the
     * no-color swatch, drawn outlined and struck through.
     */
    color: CssColor | 'transparent';
}
/** Application `data-*` metadata; the group's own markers stay protected. */
type ColorSwatchesRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
type ColorSwatchesProps = {
    /** The radio group name the chosen value submits under. */
    name: string;
    swatches: readonly ColorSwatch[];
    /** The chosen swatch's value. */
    value?: string;
    size?: ColorSwatchesSize;
    disabled?: boolean;
    /** Delegated `data-action` on each radio; listen for `change`. */
    action?: string;
    /** Associate the radios with a form outside their ancestor chain. */
    form?: string;
    /** The group's id. */
    id?: string;
    className?: string;
    rootAttributes?: ColorSwatchesRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
} & ({
    label: string;
    ariaLabel?: never;
} | {
    label?: never;
    ariaLabel: string;
});
/**
 * A fixed palette: a group of round color swatches with no visible text, one
 * of which is chosen. It is a native radio group, so arrow keys move the
 * choice, Tab reaches it once, and the chosen value submits under `name`.
 * Each swatch is named by its color's label (also its hover hint), and the
 * chosen one wears a ring that does not rely on its hue. A `'transparent'`
 * swatch offers "no color".
 */
declare function ColorSwatches({ name, swatches, value, label, ariaLabel, size, disabled, action, form, id, className, rootAttributes, slot, }: ColorSwatchesProps): kerfjs.SafeHtml;

export { type ColorSwatch, ColorSwatches, type ColorSwatchesProps, type ColorSwatchesRootAttributes, type ColorSwatchesSize };
```

## `@kerfjs/ui/color-picker`

```ts
import * as kerfjs from 'kerfjs';
import { ColorSwatch } from './color-swatches.js';
import './css-values.js';

/** Hue 0–360, saturation and value (brightness) 0–1, and alpha 0–1. */
interface Hsva {
    h: number;
    s: number;
    v: number;
    a: number;
}

/** The channel fields the picker shows: RGB, HSL, HSB (HSV), or one gray level. */
type ColorPickerMode = 'rgb' | 'hsl' | 'hsb' | 'gray';
/** A titled group of app-owned colors, such as "Document Colors". */
interface ColorPickerSamples {
    title: string;
    swatches: readonly ColorSwatch[];
}
/** Application `data-*` metadata; the picker's own markers stay protected. */
type ColorPickerRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
/** The delegated action every preset and sample swatch carries. */
declare const COLOR_PICKER_SWATCH_ACTION = "kui-color-picker-swatch";
interface ColorPickerProps {
    /** The picker's id; it also prefixes its inner ids. */
    id: string;
    /** The picker's accessible name. */
    label: string;
    /**
     * The color, as CSS color text (`#rrggbb[aa]`, `rgb()`, `hsl()`); invalid
     * text shows black. The picker reports `#rrggbb`, or `#rrggbbaa` below
     * full opacity.
     */
    value: string;
    /** The channel fields shown (default `rgb`). */
    mode?: ColorPickerMode;
    /** Offer opacity: an alpha slider and field (default true). */
    alpha?: boolean;
    /** A form field name the hex value submits under. */
    name?: string;
    /** Associate the hidden input with a form outside its ancestor chain. */
    form?: string;
    /**
     * Offer a button that samples a color from the screen, where the browser
     * provides the EyeDropper API (default true; hidden elsewhere).
     */
    eyedropper?: boolean;
    /** A preset row of swatches under the controls. */
    presets?: readonly ColorSwatch[];
    /** Titled groups of app-owned colors under the presets. */
    samples?: readonly ColorPickerSamples[];
    /**
     * A `data-action` for an "Add to Samples" button in the controls row; the
     * app reads the picker's current value and adds it to its samples.
     */
    addSampleAction?: string;
    disabled?: boolean;
    className?: string;
    rootAttributes?: ColorPickerRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * The labels, accessible names, maximum, and spoken unit of each channel per
 * mode; the mode's sliders and fields both follow it.
 */
declare const COLOR_PICKER_CHANNELS: Record<ColorPickerMode, readonly {
    short: string;
    name: string;
    max: number;
    unit: '' | '%' | '°';
}[]>;
/** The rounded channel values a mode shows for an HSV color. */
declare function colorPickerChannels(mode: ColorPickerMode, hsv: Hsva): number[];
/** One channel slider's attributes; see {@link colorPickerSlider}. */
interface ColorPickerSliderState {
    max: number;
    value: string;
    label: string;
    valueText: string;
    style: string;
}
/**
 * The attributes of one channel slider for a mode's exact channel values:
 * its range, value, accessible name and spoken value, and an inline style
 * with the track gradient of the colors that channel produces while the
 * others hold (the full rainbow for the HSL and HSB hue) and the color under
 * the thumb.
 * `undefined` for a slot the mode does not use.
 */
declare function colorPickerSlider(mode: ColorPickerMode, index: number, values: readonly number[]): ColorPickerSliderState | undefined;
/** The area's spoken value. */
declare function colorPickerAreaText(hsv: Hsva): string;
/** The CSS custom properties that place the thumbs and paint the tracks. */
declare function colorPickerStyle(hsv: Hsva): string;
/**
 * A full color picker panel: a saturation and brightness area; a slider for
 * each channel of the color model (red, green, and blue; hue, saturation, and
 * lightness or brightness; or one gray level), each track painting the colors
 * that channel produces while the others hold (the hue track the full
 * rainbow); an optional opacity slider on
 * a checkerboard; a color-model menu (RGB, HSL, HSB, Grayscale) with its
 * channel fields, a hex field (8 digits below full
 * opacity) and an opacity field, an optional screen sampler (EyeDropper), and
 * optional preset and sample swatches. The controlled `value` renders it;
 * wire `wireColorPickers` from `@kerfjs/ui/wire-color-pickers` to make it
 * interactive. The interactive surface belongs to that wiring after the first
 * render, so a drag never fights a re-render; a new `value` from the app
 * resynchronizes it.
 */
declare function ColorPicker({ id, label, value, mode, alpha, name, form, eyedropper, presets, samples, addSampleAction, disabled, className, rootAttributes, slot, }: ColorPickerProps): kerfjs.SafeHtml;

export { COLOR_PICKER_CHANNELS, COLOR_PICKER_SWATCH_ACTION, ColorPicker, type ColorPickerMode, type ColorPickerProps, type ColorPickerRootAttributes, type ColorPickerSamples, type ColorPickerSliderState, colorPickerAreaText, colorPickerChannels, colorPickerSlider, colorPickerStyle };
```

## `@kerfjs/ui/color-field`

```ts
import * as kerfjs from 'kerfjs';
import { ColorPickerMode } from './color-picker.js';
import './color-swatches.js';
import './css-values.js';

/** `default` matches TextField's box; `compact` its compact size. */
type ColorFieldSize = 'default' | 'compact';
/** Application `data-*` metadata; the field's own markers stay protected. */
type ColorFieldRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
type ColorFieldProps = {
    /** The trigger's id; it also prefixes the hint and error ids. */
    id: string;
    /** CSS color text; invalid text shows black. */
    value: string;
    /** The picker's model when it opens (default `rgb`). */
    mode?: ColorPickerMode;
    /** Offer opacity in the picker (default true). */
    alpha?: boolean;
    /** A form field name the hex value submits under. */
    name?: string;
    /** Associate the hidden input with a form outside its ancestor chain. */
    form?: string;
    /** Supporting text below the field, also its description. */
    hint?: string;
    /** An error below the field that marks it invalid. */
    error?: string;
    size?: ColorFieldSize;
    disabled?: boolean;
    required?: boolean;
    className?: string;
    rootAttributes?: ColorFieldRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
} & ({
    label: string;
    ariaLabel?: never;
} | {
    label?: never;
    ariaLabel: string;
});
/**
 * A form field for a color: a label above a trigger that shows the current
 * color as a swatch and its hex value. Pressing it opens a ColorPicker in an
 * AnchoredSurface anchored to the field; Escape or a press outside closes it
 * and focus returns to the trigger. Wire `wireColorFields` from
 * `@kerfjs/ui/wire-color-fields`; it previews edits on the trigger, reports
 * them, and the app re-renders with the new value.
 */
declare function ColorField({ id, value, mode, alpha, name, form, label, ariaLabel, hint, error, size, disabled, required, className, rootAttributes, slot, }: ColorFieldProps): kerfjs.SafeHtml;

export { ColorField, type ColorFieldProps, type ColorFieldRootAttributes, type ColorFieldSize };
```

## `@kerfjs/ui/search-field-model`

```ts
export { b as SearchFieldModel, c as SearchFieldModelOptions, e as SearchFieldResolvedToken, f as SearchFieldRule, g as SearchFieldState, h as SearchFieldStructure, i as SearchFieldSuggestion, n as createSearchFieldModel } from './search-field-DMb9lWoQ.js';
import 'kerfjs';
import './semantic-content-BbzjvSu9.js';
import './extension-attributes-CnqvBmj3.js';
```

## `@kerfjs/ui/tag-field`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

/** The delegated actions a TagField's controls carry; `wireTagFields` handles them. */
declare const tagFieldActions: {
    readonly edit: "edit-tag-field-tag";
    readonly remove: "remove-tag-field-tag";
    readonly clear: "clear-tag-field";
};
interface TagFieldProps {
    /** The field's id: the editor's identity and the prefix of its label and hint ids. */
    id: string;
    /** The visible label, which also names the field. */
    label: string;
    /** The tags, in order. Each is submitted as its own `name` value. */
    tags: readonly string[];
    /** The form field name each tag submits under. */
    name?: string;
    /** Associate the hidden inputs with a form outside their ancestor chain. */
    form?: string;
    /** Placeholder while the field is empty (default `Add tag…`). */
    placeholder?: string;
    /** Placeholder after the last tag (default `Add another…`). */
    morePlaceholder?: string;
    /** Supporting text below the field, also its description. */
    hint?: string;
    /** An error that replaces the hint and marks the field invalid. */
    error?: string;
    /** The most tags it accepts; `wireTagFields` refuses more. */
    max?: number;
    required?: boolean;
    disabled?: boolean;
    /** The leading glyph (default a Lucide `tag`). */
    icon?: KerfUiContent;
    /** The clear button's accessible name (default `Clear Tags`). */
    clearLabel?: string;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A form field that collects short values as removable tags: SearchField's
 * token editor in its `form-field` presentation, with each tag a chip and a
 * hidden input that submits it under `name`. Typing then Enter (or a
 * delimiter such as a comma) adds a tag; Backspace at the start removes the
 * last one; each chip's label edits it and its × removes it. The app owns
 * the tag list: wire `wireTagFields` from `@kerfjs/ui/wire-tag-fields` and
 * re-render with the list its `onChange` reports.
 */
declare function TagField({ id, label, tags, name, form, placeholder, morePlaceholder, hint, error, max, required, disabled, icon, clearLabel, className, slot, rootAttributes, }: TagFieldProps): kerfjs.SafeHtml;

export { TagField, type TagFieldProps, tagFieldActions };
```

## `@kerfjs/ui/combobox`

```ts
import * as kerfjs from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

/** A suggestion: a plain string, or a value with a distinct visible label. */
type ComboboxSuggestion = string | {
    value: string;
    label: string;
};
interface ComboboxProps {
    /** Unique id; it also identifies the field in `wireComboboxes` reports. */
    id: string;
    /** Visible field label. */
    label: string;
    /** Suggestions to filter as the person types. */
    suggestions: readonly ComboboxSuggestion[];
    /**
     * Text on first render and native form reset. Keep this value stable while the
     * user edits. Changing it while focused updates the reset value; changing it
     * after blur also replaces the displayed text.
     */
    value?: string;
    placeholder?: string;
    /** Optional hint below the field, such as "Press Enter to add". */
    hint?: string;
    /** Form field name. */
    name?: string;
    /**
     * Offer to create the typed text when it matches no suggestion; the option
     * reads `createLabel` with `{value}` replaced. Omit to only allow
     * suggestions. Default `Create “{value}”`.
     */
    createLabel?: string | false;
    disabled?: boolean;
    className?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A free-text field with a filtered suggestion list that can also create a new
 * value: the ARIA combobox pattern on a native input with the themed Web
 * Awesome field chrome. `wireComboboxes` filters, moves the active option,
 * and reports commits (Enter, comma, or a click). Use `Select` when only
 * existing values are allowed and nothing is typed.
 */
declare function Combobox({ id, label, suggestions, value, placeholder, hint, name, createLabel, disabled, className, rootAttributes, }: ComboboxProps): kerfjs.SafeHtml;

export { Combobox, type ComboboxProps, type ComboboxSuggestion };
```

## `@kerfjs/ui/text-field`

```ts
import { SafeHtml } from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';

/** `default` is the 44px control height; `compact` is 33px with smaller text. */
type TextFieldSize = 'default' | 'compact';
/** Corner shape for a single-line field. */
type TextFieldShape = 'rounded' | 'pill';
/** The kinds of single-line value a TextField takes. */
type TextFieldType = 'text' | 'email' | 'password' | 'search' | 'url' | 'tel' | 'number' | 'date';
/** Native virtual-keyboard hint for an input or textarea. */
type TextFieldInputMode = 'none' | 'text' | 'decimal' | 'numeric' | 'tel' | 'search' | 'email' | 'url';
/** Application `data-*` metadata; the TextField's own markers stay protected. */
type TextFieldRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
/**
 * The field's accessible name: a visible `label`, or `ariaLabel` when the
 * surrounding content already names it.
 */
type TextFieldName = {
    label: string;
    ariaLabel?: never;
} | {
    label?: never;
    ariaLabel: string;
};
type TextFieldProps = TextFieldName & TextFieldOptions;
/**
 * An icon toggle button inside the end of the field (KF-3Y2GS2), such as a
 * password's Show. A multi-line field pins it to its
 * top end (KF-8FCJ02). The application flips
 * `pressed` in its `action` handler.
 */
interface TextFieldToggle {
    /** The button's accessible name. */
    label: string;
    /** Its icon, such as a `LucideIcon`. */
    icon: KerfUiContent;
    /** Whether the toggle is on (`aria-pressed`). */
    pressed: boolean;
    /** Delegated `data-action` the application handles. */
    action: string;
}
interface TextFieldOptions {
    /** Independent control beside the visible label, including on a multiline field. */
    labelAccessory?: SafeHtml;
    /** The controlled value. */
    value?: string;
    /**
     * Buffer typing (KF-FBNMEZ): the field keeps its text while the person
     * types and reports it with a bubbling `kui-commit` event once typing
     * pauses for this many milliseconds, and at once on blur, Enter (single
     * line), form submit, and clear. Listen for `kui-commit` instead of
     * `input` to keep keystrokes off an expensive app render. Needs
     * `wireTextFields(root)`; `flushTextFieldCommits(root)` sends a pending
     * commit early.
     */
    commitDelay?: number;
    name?: string;
    placeholder?: string;
    /** Supporting text below the field, also its accessible description. */
    hint?: string;
    /**
     * A validation message: shown below the field in the danger color, added
     * to its description, and marking it `aria-invalid`.
     */
    error?: string;
    size?: TextFieldSize;
    /** Single-line box shape (default `rounded`). */
    shape?: TextFieldShape;
    /** A leading decorative icon, such as a `LucideIcon` (single-line only). */
    icon?: KerfUiContent;
    /**
     * A clear button while the field has a value (single-line only). Needs
     * `wireTextFields(root)`, which clears the field and announces `input`.
     */
    clearable?: boolean;
    /** The clear button's accessible name (default `Clear`). */
    clearLabel?: string;
    /** An icon toggle button inside the end of the field (top end when multi-line). */
    toggle?: TextFieldToggle;
    /** The most characters the field accepts (native `maxlength`). */
    maxLength?: number;
    /**
     * Show a live `count / maxLength` below the field. Needs `maxLength` and
     * `wireTextFields(root)`, which updates it as people type.
     */
    showCount?: boolean;
    /** Single-line value kind (default `text`); `date` uses the native picker. */
    type?: TextFieldType;
    /** Native lower bound for `type="number"` (number or numeric string). */
    min?: number | string;
    /** Native upper bound for `type="number"` (number or numeric string). */
    max?: number | string;
    /** Native number increment (number, numeric string, or `"any"`). */
    step?: number | string;
    /** A multi-line field: a `<textarea>`. */
    multiline?: boolean;
    /** A multi-line field's height in lines (default 3). */
    rows?: number;
    /**
     * Grow a multi-line field with its content from `rows` up to this many
     * lines, then scroll.
     */
    maxRows?: number;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    /** Request native focus on insertion or when the containing dialog opens. */
    autofocus?: boolean;
    autocomplete?: string;
    /** Native capitalization behavior for exact or prose entry. */
    autocapitalize?: 'off' | 'none' | 'on' | 'sentences' | 'words' | 'characters';
    /** Native autocorrection hint. */
    autocorrect?: 'on' | 'off';
    /** Native virtual-keyboard hint. */
    inputMode?: TextFieldInputMode;
    /** Native spelling check; serialized as the enumerated HTML value. */
    spellcheck?: boolean;
    /** The input's id, for an external label or form. */
    id?: string;
    className?: string;
    /** Safe `data-*` metadata (a `data-key`). */
    rootAttributes?: TextFieldRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A text input with its label above, an optional leading icon, clear
 * button, and end toggle, and supporting or error text below, at the 44px control height or
 * compact. `multiline` makes it a textarea that can grow with its content.
 * The native label focuses the input and an accessory sits outside that label.
 * The input takes its name directly from `label` or `ariaLabel`.
 */
declare function TextField({ label, labelAccessory, ariaLabel, value, commitDelay, name, placeholder, hint, error, size, shape, icon, clearable, clearLabel, toggle, maxLength, showCount, type, min, max, step, multiline, rows, maxRows, disabled, readOnly, required, autofocus, autocomplete, autocapitalize, autocorrect, inputMode, spellcheck, id, className, rootAttributes, slot, }: TextFieldProps): SafeHtml;

export { TextField, type TextFieldInputMode, type TextFieldName, type TextFieldOptions, type TextFieldProps, type TextFieldRootAttributes, type TextFieldShape, type TextFieldSize, type TextFieldToggle, type TextFieldType };
```

## `@kerfjs/ui/checkbox`

```ts
import { SafeHtml } from 'kerfjs';

/** `default` is a 20px box beside 16px text; `compact` an 18px box and 14px text. */
type CheckboxSize = 'default' | 'compact';
/** Application `data-*` metadata; the Checkbox's own markers stay protected. */
type CheckboxRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
interface CheckboxProps {
    /** The visible label, which is also the checkbox's accessible name. */
    label: string;
    /** Independent control at the end of the visible label line. */
    labelAccessory?: SafeHtml;
    checked?: boolean;
    /**
     * A mixed state, such as a parent of partly checked children. Needs
     * `wireCheckboxes(root)`, which sets the native `indeterminate` property.
     */
    indeterminate?: boolean;
    name?: string;
    /** The value submitted while checked (native default `on`). */
    value?: string;
    /** Supporting text below the label, also the checkbox's description. */
    hint?: string;
    /** Quiet italic text below the hint, included in the checkbox's description. */
    hintDetail?: string;
    /** A validation message: shown in the danger color and marking it invalid. */
    error?: string;
    size?: CheckboxSize;
    disabled?: boolean;
    required?: boolean;
    /** Delegated `data-action` on the input; listen for `change`. */
    action?: string;
    /** Associate the input with a form outside its ancestor chain. */
    form?: string;
    /** The input's id. */
    id?: string;
    className?: string;
    /** Safe `data-*` metadata (a `data-key`). */
    rootAttributes?: CheckboxRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A native checkbox drawn as a Kerf box beside its label, with optional hint
 * and error text aligned under the label, a mixed (indeterminate) state, and
 * native form participation.
 */
declare function Checkbox(props: CheckboxProps): SafeHtml;

export { Checkbox, type CheckboxProps, type CheckboxRootAttributes, type CheckboxSize };
```

## `@kerfjs/ui/checkbox-group`

```ts
import * as kerfjs from 'kerfjs';

/** `default` is a 20px box beside 16px text; `compact` 18px and 14px. */
type CheckboxGroupSize = 'default' | 'compact';
/** `vertical` stacks the choices; `horizontal` lines them up and wraps. */
type CheckboxGroupOrientation = 'vertical' | 'horizontal';
type CheckboxGroupAppearance = 'default' | 'list-row';
/** Application `data-*` metadata; the CheckboxGroup's own markers stay protected. */
type CheckboxGroupRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
interface CheckboxGroupChoice<Value extends string = string> {
    value: Value;
    /** Visible label; it is also the checkbox's accessible name. */
    label: string;
    /** Supporting text under this choice's label, also its description. */
    hint?: string;
    disabled?: boolean;
}
/**
 * A group is named by a visible `label` (its legend), by `ariaLabel`, or by
 * `labelledBy`, the id of a visible heading elsewhere that names it.
 */
type CheckboxGroupName = {
    label: string;
    ariaLabel?: never;
    labelledBy?: never;
} | {
    label?: never;
    ariaLabel: string;
    labelledBy?: never;
} | {
    label?: never;
    ariaLabel?: never;
    labelledBy: string;
};
interface CheckboxGroupOptions<Value extends string = string> {
    /** Native input `name`: the form field every checked value submits under. */
    name: string;
    choices: readonly CheckboxGroupChoice<Value>[];
    /** The checked values. Omit for none. */
    value?: readonly NoInfer<Value>[];
    /** Supporting text below the choices, also the group's description. */
    hint?: string;
    /** A validation message: shown in the danger color and marking it invalid. */
    error?: string;
    size?: CheckboxGroupSize;
    orientation?: CheckboxGroupOrientation;
    /** `list-row` stacks full-width labels with a leading checkbox, regardless of orientation. */
    appearance?: CheckboxGroupAppearance;
    /** Disable the whole group. */
    disabled?: boolean;
    /** Delegated `data-action` on every checkbox; listen for `change`. */
    action?: string;
    /** Associate the checkboxes with a form outside their ancestor chain. */
    form?: string;
    /** The fieldset's id. */
    id?: string;
    className?: string;
    /** Safe `data-*` metadata (a `data-key`). */
    rootAttributes?: CheckboxGroupRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
type CheckboxGroupProps<Value extends string = string> = CheckboxGroupName & CheckboxGroupOptions<Value>;
/**
 * Any number of related options among a few visible choices: a native
 * fieldset of `Checkbox`es with the group label above and hint and error text
 * below, laid out like a `RadioGroup` so stacked checkboxes and radios share
 * one control column and one 28px pitch. Every checked value submits under
 * `name`.
 */
declare function CheckboxGroup<Value extends string>({ label, ariaLabel, labelledBy, name, choices, value, hint, error, size, orientation, appearance, disabled, action, form, id, className, rootAttributes, slot, }: CheckboxGroupProps<Value>): kerfjs.SafeHtml;

export { CheckboxGroup, type CheckboxGroupAppearance, type CheckboxGroupChoice, type CheckboxGroupName, type CheckboxGroupOptions, type CheckboxGroupOrientation, type CheckboxGroupProps, type CheckboxGroupRootAttributes, type CheckboxGroupSize };
```

## `@kerfjs/ui/radio-group`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';

/** `default` is a 20px circle beside 16px text; `compact` 18px and 14px. */
type RadioGroupSize = 'default' | 'compact';
/** `vertical` stacks the choices; `horizontal` lines them up and wraps. */
type RadioGroupOrientation = 'vertical' | 'horizontal';
/**
 * `list` draws a circle beside each label; `tiles` draws each choice as a
 * framed preview with its label underneath, in a wrapping grid (KF-C29WJ9).
 */
type RadioGroupPresentation = 'list' | 'tiles';
/** Application `data-*` metadata; the RadioGroup's own markers stay protected. */
type RadioGroupRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
interface RadioGroupChoice<Value extends string = string> {
    value: Value;
    /** Visible label; it is also the radio's accessible name. */
    label: string;
    /** Supporting text under this choice's label, also its description. */
    hint?: string;
    disabled?: boolean;
    /**
     * Decorative artwork for a `tiles` choice (a small SVG or image of what
     * choosing it looks like), framed above the label and hidden from
     * assistive technology: the label names the choice. Ignored by `list`.
     */
    preview?: KerfUiContent;
}
/** A group is named by a visible `label` (its legend) or by `ariaLabel`. */
type RadioGroupName = {
    label: string;
    ariaLabel?: never;
} | {
    label?: never;
    ariaLabel: string;
};
interface RadioGroupOptions<Value extends string = string> {
    /** Native input `name`: the form field the selected value submits under. */
    name: string;
    choices: readonly RadioGroupChoice<Value>[];
    /** The selected value. Omit for no selection. */
    value?: NoInfer<Value>;
    /** Supporting text below the choices, also the group's description. */
    hint?: string;
    /** A validation message: shown in the danger color and marking it invalid. */
    error?: string;
    size?: RadioGroupSize;
    /** Ignored by `tiles`, whose grid always wraps. */
    orientation?: RadioGroupOrientation;
    /** `list` (default) or `tiles`, for choices best told apart by a preview. */
    presentation?: RadioGroupPresentation;
    /** Require a selection for native form validation. */
    required?: boolean;
    /** Disable the whole group. */
    disabled?: boolean;
    /** Delegated `data-action` on every radio; listen for `change`. */
    action?: string;
    /** Associate the radios with a form outside their ancestor chain. */
    form?: string;
    /** The fieldset's id. */
    id?: string;
    className?: string;
    /** Safe `data-*` metadata (a `data-key`). */
    rootAttributes?: RadioGroupRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
type RadioGroupProps<Value extends string = string> = RadioGroupName & RadioGroupOptions<Value>;
/**
 * One exclusive choice among a few visible options: a native fieldset of
 * radios, each drawn as a Kerf circle beside its label, with the group label
 * above and hint and error text below. The browser owns the interaction: one
 * Tab stop, arrow keys move and select, and the checked value submits.
 * `presentation="tiles"` draws each choice as a framed preview tile with a
 * selected ring and check, for choices such as a color scheme.
 */
declare function RadioGroup<Value extends string>({ label, ariaLabel, name, choices, value, hint, error, size, orientation, presentation, required, disabled, action, form, id, className, rootAttributes, slot, }: RadioGroupProps<Value>): kerfjs.SafeHtml;

export { RadioGroup, type RadioGroupChoice, type RadioGroupName, type RadioGroupOptions, type RadioGroupOrientation, type RadioGroupPresentation, type RadioGroupProps, type RadioGroupRootAttributes, type RadioGroupSize };
```

## `@kerfjs/ui/switch`

```ts
import { SafeHtml } from 'kerfjs';

/** `default` is a 35×20 track beside 16px text; `compact` 31.5×18 and 14px. */
type SwitchSize = 'default' | 'compact';
/** Application `data-*` metadata; the Switch's own markers stay protected. */
type SwitchRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
interface SwitchProps {
    /** The visible label, which is also the switch's accessible name. */
    label: string;
    /** Independent control at the end of the visible label line. */
    labelAccessory?: SafeHtml;
    /** Whether the setting is on. */
    checked?: boolean;
    name?: string;
    /** The value submitted while on (native default `on`). */
    value?: string;
    /** Supporting text below the label, also the switch's description. */
    hint?: string;
    /** Quiet italic text below the hint, included in the switch's description. */
    hintDetail?: string;
    /**
     * Place text after the track (default), or at the row's start with a
     * trailing track. `hidden` (KF-CQYM8J) keeps `label` as the switch's
     * accessible name without showing it, for a switch whose row already shows
     * that label, such as the trailing control of a static `ListItem` in a
     * grouped `List`. It renders the bare track, so pair it with no `hint`.
     */
    labelPlacement?: 'end' | 'start' | 'hidden';
    size?: SwitchSize;
    disabled?: boolean;
    /** Delegated `data-action` on the input; listen for `change`. */
    action?: string;
    /** Associate the input with a form outside its ancestor chain. */
    form?: string;
    /** The input's id. */
    id?: string;
    className?: string;
    /** Safe `data-*` metadata (a `data-key`). */
    rootAttributes?: SwitchRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * An on/off setting that applies immediately: a native checkbox with
 * `role="switch"`, drawn as a track and thumb beside its label, with an
 * optional hint aligned under the label.
 */
declare function Switch({ label, labelAccessory, checked, name, value, hint, hintDetail, labelPlacement, size, disabled, action, form, id, className, rootAttributes, slot, }: SwitchProps): SafeHtml;

export { Switch, type SwitchProps, type SwitchRootAttributes, type SwitchSize };
```

## `@kerfjs/ui/slider`

```ts
import * as kerfjs from 'kerfjs';
import { CssLength } from './css-values.js';

/** `default` is a 4px track with a 20px thumb at 16px text; `compact` 3px, 16px, and 14px. */
type SliderSize = 'default' | 'compact';
/** `horizontal` (default), or `vertical` with its minimum at the bottom. */
type SliderOrientation = 'horizontal' | 'vertical';
/**
 * A labeled stop under the track: a value and the text shown for it. The
 * labels are visual; the input still reports its value to assistive
 * technology. (No `<datalist>`: Chromium shrinks a styled range's track when
 * the input has a `list`.)
 */
interface SliderTick {
    value: number;
    label?: string;
}
/** Application `data-*` metadata; the Slider's own markers stay protected. */
type SliderRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
type SliderProps = {
    /** The input's id; it also derives the readout, hint, and tick ids. */
    id: string;
    /** The current value (default the midpoint of `min` and `max`, snapped to `step`). */
    value?: number;
    /** The lowest value (default 0). */
    min?: number;
    /** The highest value (default 100). */
    max?: number;
    /** The step between values (default 1). */
    step?: number;
    name?: string;
    /** Show the current value at the end of the label row, live while dragging. */
    showValue?: boolean;
    /** Text after the readout's number, such as `%` or ` px`. */
    unit?: string;
    /** Supporting text below the slider, also its description. */
    hint?: string;
    /** Labeled stops under the track. */
    ticks?: readonly SliderTick[];
    /**
     * `vertical` stands the slider up (a volume control in a popup), minimum at
     * the bottom, `length` tall; it takes no `ticks`.
     */
    orientation?: SliderOrientation;
    /** A vertical slider's length (default 160px). */
    length?: CssLength;
    size?: SliderSize;
    disabled?: boolean;
    /** Delegated `data-action` on the input; listen for `input` or `change`. */
    action?: string;
    /** Associate the input with a form outside its ancestor chain. */
    form?: string;
    className?: string;
    rootAttributes?: SliderRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
} & ({
    label: string;
    ariaLabel?: never;
} | {
    label?: never;
    ariaLabel: string;
});
/**
 * A value on a continuous or stepped range: a native `<input type="range">`
 * drawn as a track, a brand fill up to the value, and a thumb, with a label
 * row, an optional live readout (`<output>`), labeled tick stops, and a hint.
 * Keyboard, pointer, and screen-reader behavior are the platform's. Wire
 * `wireSliders` from `@kerfjs/ui/wire-sliders` above it so the fill and the
 * readout follow a drag before the app re-renders.
 */
declare function Slider({ id, value, min, max, step, name, label, ariaLabel, showValue, unit, hint, ticks, size, orientation, length, disabled, action, form, className, rootAttributes, slot, }: SliderProps): kerfjs.SafeHtml;

export { Slider, type SliderOrientation, type SliderProps, type SliderRootAttributes, type SliderSize, type SliderTick };
```

## `@kerfjs/ui/anchored-surface`

```ts
import { PopoverOptions, OverlayContent, OverlayHandle } from 'kerfjs/overlay';

/** App-facing options for a non-modal, arbitrary-content help surface. */
interface AnchoredSurfaceOptions extends Pick<PopoverOptions, 'placement' | 'align' | 'gap' | 'dismiss' | 'initialFocus' | 'onDismiss' | 'outsideIgnore' | 'container'> {
    /** Accessible name for the non-modal dialog. */
    label: string;
    /**
     * Gutter in px kept between the surface and the viewport edges when it is
     * clamped horizontally and fitted vertically. Default `8`, the same gutter as
     * the surface's maximum size.
     */
    viewportMargin?: number;
    /**
     * Where to append the surface. Default: inside the anchor's open modal
     * dialog — a native `<dialog>`'s host slot, or a slot kerf creates in a
     * `wa-dialog` / `wa-drawer` — so the surface stays interactive there;
     * otherwise `document.body`. Pass an element only for a modal context kerf
     * cannot resolve; an element inside an open modal closes the surface with it.
     */
    container?: Element;
    /**
     * Surface tone. `'default'` follows the anchor's color scheme. `'dark'` is
     * the loud, inverse tone of a `ToolbarControlGroup` / `ToolbarText`
     * `tone="dark"`, for a popup anchored to dark media chrome (a volume popup
     * over a video preview): dark beside a light page and light beside a dark
     * one, so the popup matches the control group that opened it. The surface
     * takes the opposite of the anchor's color scheme, so it and every Kerf UI
     * or Web Awesome component inside it resolve the same semantic
     * `light-dark()` tokens to the other side: no new colors, no child
     * overrides. While open it follows a live switch of that scheme (the OS
     * preference, or an app theme class or attribute on an ancestor). Default
     * `'default'`.
     */
    tone?: AnchoredSurfaceTone;
}
/** {@link AnchoredSurfaceOptions.tone}: follow the anchor's scheme, or invert it. */
type AnchoredSurfaceTone = 'default' | 'dark';
/** A viewport pointer location; `context` is the element under the pointer. */
interface AnchoredSurfacePoint {
    x: number;
    y: number;
    /**
     * Pass the event target when opening from inside a modal dialog, native or
     * Web Awesome (`wa-dialog`, `wa-drawer`). The dark tone also reads its
     * color scheme from `context`, so a region with its own `color-scheme` is
     * honored; without it the scheme is the modal scope's (or the page's).
     */
    context?: Element;
}
/**
 * Open app-owned content beside an element. The surface owns its Kerf UI chrome;
 * kerfjs/overlay owns positioning, top-layer/modal hosting, focus, and dismissal.
 * The surface stays `viewportMargin` inside the viewport edges and fits its
 * height to the room beside the anchor (the roomier side when neither holds it),
 * scrolling its content; `--kui-anchored-surface-available-height` exposes that
 * room to the content, updated as the page scrolls or resizes.
 * The caller owns content, action policy, and calling `close()` when an action
 * completes. `initialFocus` defaults to the first focusable descendant; set it
 * to `false` for read-only help that should leave focus on its trigger.
 */
declare function openAnchoredSurface(anchor: Element, content: OverlayContent, options: AnchoredSurfaceOptions): OverlayHandle;
/**
 * Open the same surface at pointer coordinates. The temporary anchor has no
 * layout or hit target. `context` keeps a surface opened inside a modal dialog
 * in that dialog's interactive host slot; it is removed on close or failure.
 */
declare function openAnchoredSurfaceAt(point: AnchoredSurfacePoint, content: OverlayContent, options: AnchoredSurfaceOptions): OverlayHandle;

export { type AnchoredSurfaceOptions, type AnchoredSurfacePoint, type AnchoredSurfaceTone, openAnchoredSurface, openAnchoredSurfaceAt };
```

## `@kerfjs/ui/button`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { BadgeTone } from './badge.js';
import './bound-text-APboV7wZ.js';
import './css-values.js';
import './semantic-tone-CdW013KF.js';

/** The color family: `neutral` (default), `brand` for the main action, `success` for a positive one, `danger` for a destructive one. */
type ButtonTone = 'neutral' | 'brand' | 'success' | 'danger';
/**
 * How loudly it asks: `primary` (default) fills the button, `secondary`
 * outlines it, `plain` shows only its text until hovered, and `link` draws it
 * as an inline text link (the tone's link color, underlined, no box). Any
 * Button takes any emphasis, whether it renders a `<button>` or a link.
 */
type ButtonEmphasis = 'primary' | 'secondary' | 'plain' | 'link';
/** Where a link Button opens. */
type ButtonLinkTarget = '_self' | '_blank' | '_parent' | '_top';
/**
 * A link Button's destination: a URL (a `URL` or a string), or a URL with
 * the `target` it opens in. A `URL` is written as its `.href`.
 */
type ButtonLink = URL | string | {
    readonly href: URL | string;
    readonly target?: ButtonLinkTarget;
};
/** `default` is the 44px control height; `compact` is 33px with smaller text. */
type ButtonSize = 'default' | 'compact';
/** Corner shape: the shared `rounded` control radius (default) or a full `pill`. */
type ButtonShape = 'rounded' | 'pill';
/** What a form button does: `button` (default), `submit`, or `reset`. */
type ButtonType = 'button' | 'submit' | 'reset';
/** Application `data-*` metadata; the Button's own markers stay protected. */
type ButtonRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
/** A Button's visible label: text or rendered content, never empty. */
type ButtonLabel = string | Exclude<KerfUiContent, null | undefined | boolean>;
/**
 * A labeled button (its label names it; `ariaLabel` only when the label is
 * not enough), or an icon-only square named by `ariaLabel`.
 */
type ButtonContent = {
    /** The label. */
    children: ButtonLabel;
    /** A leading icon, such as a `LucideIcon`; it is decorative. */
    icon?: KerfUiContent;
    ariaLabel?: string;
} | {
    children?: undefined;
    /** The icon of an icon-only square button. */
    icon: KerfUiContent;
    /** The accessible name an icon-only button needs. */
    ariaLabel: string;
};
type ButtonProps = ButtonContent & ButtonOptions;
interface ButtonOptions {
    tone?: ButtonTone;
    emphasis?: ButtonEmphasis;
    size?: ButtonSize;
    /** Corner shape (default `rounded`). */
    shape?: ButtonShape;
    /**
     * Span the full width of the parent instead of sizing to the label, as on
     * `SplitButton`. The label stays centered and ellipsizes when it no longer
     * fits.
     */
    fill?: boolean;
    /**
     * Make it a toggle: `aria-pressed` reports the state, and a pressed look is
     * drawn on top of the tone and emphasis. The application owns the state and
     * flips it in its `action` handler. A link (`link` or `href`) cannot be a
     * toggle, and neither can a Button with the `link` emphasis.
     */
    pressed?: boolean;
    /**
     * Make it a disclosure control: `aria-expanded` reports whether the
     * content it shows or hides is open (KF-DE348P). The application owns the
     * state and flips it in its `action` handler; pair it with a
     * `DisclosureArrow` icon. A link (`link` or `href`) cannot take it.
     */
    expanded?: boolean;
    /** Mark the current step in a sequence with `aria-current="step"`. */
    currentStep?: boolean;
    /**
     * Busy: a spinner replaces the label (which still names it) and the button
     * reports `aria-busy`. Presses still reach it; the application decides
     * what a press does while it is busy.
     */
    loading?: boolean;
    disabled?: boolean;
    /** A form button's behavior (default `button`, which never submits). */
    type?: ButtonType;
    name?: string;
    value?: string;
    /** The id of the form it belongs to, when it sits outside that form. */
    form?: string;
    /**
     * Render a link instead of a `<button>`: a URL, or `{ href, target }`. The
     * Button keeps its emphasis (set `emphasis="link"` for a text link). The
     * preferred spelling of `href` + `target`; give one or the other, not both.
     */
    link?: ButtonLink;
    /** Render a link instead of a `<button>`; `link` is the preferred form. */
    href?: string;
    /** Where an `href` link opens; with `link`, pass `{ href, target }`. */
    target?: ButtonLinkTarget;
    /** Delegated `data-action` the application handles. */
    action?: string;
    /**
     * The id of a native `popover` element this button opens or closes (the
     * Popover API's invoker; KF-PAMQNM). A link Button cannot take it.
     */
    popoverTarget?: string;
    /** What the button does to its `popoverTarget`; the browser default is `toggle`. */
    popoverTargetAction?: 'toggle' | 'show' | 'hide';
    /** The kind of popup the button opens, reported as `aria-haspopup`. */
    ariaHasPopup?: 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog';
    /**
     * Keep the button's focus ring inside its box when an ancestor clips
     * overflow. The inset ring is two-tone, a surface-colored line inside the
     * ring color, so it stays visible on a loud fill of the ring's own hue.
     */
    focusRingInset?: boolean;
    /**
     * A count, short text, or `true` for a text-free dot over the button's
     * top-trailing corner, such as how many items a filter hides. A count of 0
     * or less, or empty text, shows no badge; a count past `badgeMax` shows
     * `99+`. It stays out of the accessible name unless `badgeLabel` names it.
     */
    badge?: number | string | true;
    /** The largest count shown before `badgeMax+` (default 99). */
    badgeMax?: number;
    /**
     * Words for the badge ("3 hidden"), added to the button's name while the
     * badge shows.
     */
    badgeLabel?: string;
    /** The badge's tone (default `danger`). */
    badgeTone?: BadgeTone;
    /**
     * Native hover text that says more than the name, such as "More Actions
     * for report.pdf". An icon-only Button already gets a help tag with its
     * `ariaLabel` (with `@kerfjs/ui/help-tags-register`); a `title` replaces
     * that tag.
     */
    title?: string;
    id?: string;
    className?: string;
    /** Safe `data-*` metadata (a `data-key`, `data-dialog-close`). */
    rootAttributes?: ButtonRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A standalone action button: a native `<button>` (or a link with `link`)
 * in one of four tones and four emphases, including an inline text link, at the 44px control height or
 * compact, with a label or as an icon-only square, rounded or pill-shaped,
 * sized to its label or filling its parent's width, and optionally a
 * `pressed` toggle or `currentStep` marker. Inside a
 * `ToolbarControlGroup`, use a plain `<button>`, which the group styles; use
 * Button for a dialog footer, a form, or a standalone action beside other
 * content.
 */
declare function Button({ children, tone, emphasis, size, shape, fill, pressed, expanded, currentStep, icon, loading, disabled, type, name, value, form, link, href: hrefProp, target: targetProp, action, popoverTarget, popoverTargetAction, ariaHasPopup, focusRingInset, badge, badgeMax, badgeLabel, badgeTone, ariaLabel, title, id, className, rootAttributes, slot, }: ButtonProps): kerfjs.SafeHtml;

export { Button, type ButtonContent, type ButtonEmphasis, type ButtonLabel, type ButtonLink, type ButtonLinkTarget, type ButtonOptions, type ButtonProps, type ButtonRootAttributes, type ButtonShape, type ButtonSize, type ButtonTone, type ButtonType };
```

## `@kerfjs/ui/split-button`

```ts
import { SafeHtml } from 'kerfjs';

/** The color family used by the two halves. */
type SplitButtonTone = 'brand' | 'neutral' | 'success' | 'warning' | 'danger';
/** A filled, outlined, or borderless split control. */
type SplitButtonEmphasis = 'primary' | 'secondary' | 'plain';
/** Corner shape: the shared `rounded` control radius (default) or a full `pill`, as on `Button`. */
type SplitButtonShape = 'rounded' | 'pill';
type SplitButtonRootAttributes = Readonly<Record<`data-${string}`, string | undefined> & {
    'data-component'?: never;
    'data-tone'?: never;
    'data-emphasis'?: never;
    'data-icon-only'?: never;
    'data-fill'?: never;
    'data-busy'?: never;
    'data-shape'?: never;
    'data-focus-ring-inset'?: never;
}>;
interface SplitButtonProps {
    /** Visible primary label. */
    label: string;
    /** Delegated `data-action` of the primary half. */
    action: string;
    /** Optional decorative leading icon of the primary half. */
    icon?: SafeHtml;
    /** Primary accessible name when it should say more than `label`. */
    accessibleLabel?: string;
    /** Accessible name (and tooltip) of the options trigger. */
    optionsLabel: string;
    /** Delegated `data-action` of the options trigger, which opens the app's menu. */
    optionsAction: string;
    /** Whether the options menu is open, exposed as `aria-expanded`. */
    optionsExpanded?: boolean;
    /** What the options trigger opens, exposed as `aria-haspopup`; defaults to `menu`. */
    optionsPopup?: 'menu' | 'dialog' | 'listbox';
    /** Element id the options trigger controls, exposed as `aria-controls`. */
    optionsControls?: string;
    /** The tone defaults to `brand`. Switch it (for example to `neutral`) while running. */
    tone?: SplitButtonTone;
    /** A filled primary action (default), a quiet outline, or a quiet borderless control. */
    emphasis?: SplitButtonEmphasis;
    /** The app-owned toggle state of the primary half, exposed as `aria-pressed`. */
    pressed?: boolean;
    /** Span the full width of the parent instead of sizing to the label. */
    fill?: boolean;
    /** Corner shape (default `rounded`); `pill` fully rounds both outer ends. */
    shape?: SplitButtonShape;
    /**
     * Keep each half's focus ring inside its box when an ancestor clips
     * overflow. The inset ring is two-tone, a surface-colored line inside the
     * ring color, so it stays visible on every loud fill.
     */
    focusRingInset?: boolean;
    /** Show work in progress: a spinner replaces the icon and the primary is `aria-busy`. */
    busy?: boolean;
    /** Disable the primary half. */
    disabled?: boolean;
    /** Disable the options trigger. */
    optionsDisabled?: boolean;
    /** Native tooltip of the primary half, for example why it is disabled. */
    title?: string;
    className?: string;
    /** Safe `data-*` metadata; SplitButton-owned markers stay protected. */
    rootAttributes?: SplitButtonRootAttributes;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/** An icon-only primary half still needs its own accessible name. */
interface SplitButtonIconProps extends Omit<SplitButtonProps, 'label' | 'icon' | 'accessibleLabel'> {
    label?: undefined;
    icon: SafeHtml;
    accessibleLabel: string;
}
/**
 * An action or toggle with an attached options trigger. Both halves are
 * native buttons, and the application owns the options menu, toggle state,
 * and running state.
 */
declare function SplitButton({ label, action, icon, accessibleLabel, optionsLabel, optionsAction, optionsExpanded, optionsPopup, optionsControls, tone, emphasis, pressed, fill, shape, focusRingInset, busy, disabled, optionsDisabled, title, className, rootAttributes, slot, }: SplitButtonProps | SplitButtonIconProps): SafeHtml;

export { SplitButton, type SplitButtonEmphasis, type SplitButtonIconProps, type SplitButtonProps, type SplitButtonShape, type SplitButtonTone };
```

## `@kerfjs/ui/file-picker`

```ts
import { SafeHtml } from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { ButtonTone, ButtonEmphasis, ButtonSize } from './button.js';
import './semantic-content-BbzjvSu9.js';
import './badge.js';
import './bound-text-APboV7wZ.js';
import './css-values.js';
import './semantic-tone-CdW013KF.js';

interface FileInputProps {
    /** Accepted types, as the native `accept` attribute (`.png,image/*`). */
    accept?: string;
    /** Allow several files at once. */
    multiple?: boolean;
    /** Form field name of the native file input. */
    name?: string;
    /** Identifies this picker in `wireFilePickers` reports. */
    pickerId?: string;
    disabled?: boolean;
    className?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
interface FilePickerTriggerProps extends FileInputProps {
    /** Visible trigger text, such as "Add". */
    label: string;
    /** Accessible name of the file input when it should say more than `label`. */
    accessibleLabel?: string;
    /** Optional decorative leading icon, normally an unsized LucideIcon. */
    icon?: SafeHtml;
    /**
     * Draw the trigger as a `Button` of this tone, so it matches the Buttons
     * beside it. Setting `tone`, `emphasis`, or `size` switches from the
     * compact link-toned trigger to the Button look (defaults `neutral`,
     * `primary`, `default`, as on Button); it stays a native file label.
     */
    tone?: ButtonTone;
    /** The Button look's emphasis: `primary`, `secondary`, `plain`, or `link`. */
    emphasis?: ButtonEmphasis;
    /** The Button look's size: `default` (44px) or `compact`. */
    size?: ButtonSize;
}
interface FileDropZoneProps extends FileInputProps {
    /** Primary copy, such as "Drop attachments here or browse". */
    title: string;
    /** Optional secondary copy, such as accepted types or a size limit. */
    detail?: string;
    /** Optional decorative icon above the copy, normally an unsized LucideIcon. */
    icon?: SafeHtml;
    /** Accessible name of the file input when it should say more than `title`. */
    accessibleLabel?: string;
    /**
     * A selector for an enclosing element (the zone's ancestor) that also
     * takes drops, such as an attachments panel: while files are dragged over
     * any part of it the zone is highlighted, and files dropped there are
     * reported for this zone (`via: 'drop'`).
     */
    dropScope?: string;
}
/**
 * A trigger that opens the native file chooser: a label around a visually
 * hidden `<input type="file">`, so a click or keyboard activation reaches the
 * input without script. It is a compact, link-toned trigger, or with `tone`,
 * `emphasis`, or `size` it looks like a `Button` of those settings. Report
 * choices with `wireFilePickers`.
 */
declare function FilePickerTrigger(props: FilePickerTriggerProps): SafeHtml;
/**
 * A dashed drop target that also opens the file chooser when clicked. While
 * files are dragged over it, `wireFilePickers` sets `data-dragging` and Kerf
 * highlights it; dropped and chosen files are reported the same way.
 */
declare function FileDropZone(props: FileDropZoneProps): SafeHtml;

export { FileDropZone, type FileDropZoneProps, FilePickerTrigger, type FilePickerTriggerProps };
```

## `@kerfjs/ui/corner-status`

```ts
import * as kerfjs from 'kerfjs';
import { K as KerfUiContent } from './semantic-content-BbzjvSu9.js';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';

/** The viewport corner a CornerStatus occupies, in logical (RTL-aware) terms. */
type CornerStatusPlacement = 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';
/** Where a CornerStatus appears: the top layer, or in flow. */
type CornerStatusPresentation = 'overlay' | 'embedded';
interface CornerStatusProps {
    /** The root id: what a `popovertarget` control or `getElementById` names. */
    id?: string;
    /** One or more `StateBanner`s, typically `urgency="status"`; they stack. */
    children: KerfUiContent;
    /** Viewport corner; defaults to `bottom-end`. */
    placement?: CornerStatusPlacement;
    /**
     * `overlay` (default) is a native `popover="manual"` host in the top layer,
     * opened by `wireCornerStatus`: above fixed and z-indexed page chrome,
     * never focused, and with no close button, light dismiss, or Escape.
     * `embedded` renders the same stack in flow for a catalog or inline use.
     */
    presentation?: CornerStatusPresentation;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A non-dismissible status surface pinned to a viewport corner — "Loading…",
 * "Updating Tickets… 3 of 12" — for app-level progress that has no better
 * home beside the affected work. The application owns its lifetime: render it
 * while the work runs and remove it when the work ends. It carries no role of
 * its own; the composed `StateBanner` is the polite live region. Use a toast
 * for transient, dismissible confirmation instead.
 */
declare function CornerStatus({ id, children, placement, presentation, className, slot, rootAttributes, }: CornerStatusProps): kerfjs.SafeHtml;

export { CornerStatus, type CornerStatusPlacement, type CornerStatusPresentation, type CornerStatusProps };
```

## `@kerfjs/ui/edge-activity-indicator`

```ts
import * as kerfjs from 'kerfjs';
import { R as RootDataAttributes } from './extension-attributes-CnqvBmj3.js';
import { S as SemanticTone } from './semantic-tone-CdW013KF.js';

interface EdgeActivityIndicatorProps {
    /** Whether work is in progress; shows the strip and runs its wave. */
    busy: boolean;
    /**
     * Optional status shown in a small pill hanging from the edge while busy.
     * The pill is a polite live region; omit it for a purely decorative strip.
     */
    message?: string;
    /** Strip and pill color; defaults to `info`. */
    tone?: SemanticTone;
    /** Clear the device's top safe area (default) or sit at the very edge. */
    inset?: 'safe-area' | 'none';
    className?: string;
    /** Application `data-*` metadata on the root, such as a row key or a
     * test hook; the component's own markers stay protected. */
    rootAttributes?: RootDataAttributes;
}
/**
 * A layout-free activity strip pinned to the top edge of the viewport: a row
 * of thin bars that ripple in a traveling wave while `busy`, plus an optional
 * hanging status pill. It allocates no layout, ignores the pointer, and its
 * bars are hidden from assistive technology; only the pill announces.
 * Kerf owns the motion: it scales in from the edge and, under reduced motion,
 * only fades.
 */
declare function EdgeActivityIndicator({ busy, message, tone, inset, className, rootAttributes, }: EdgeActivityIndicatorProps): kerfjs.SafeHtml;

export { EdgeActivityIndicator, type EdgeActivityIndicatorProps };
```

## `@kerfjs/ui/progress-bar`

```ts
import * as kerfjs from 'kerfjs';

/** The fill color: `brand` (default), or a status tone. */
type ProgressTone = 'brand' | 'success' | 'warning' | 'danger';
/** `default` is a 6px track; `compact` is 4px, for a row or table cell. */
type ProgressBarSize = 'default' | 'compact';
/**
 * Application `data-*` identity on the ProgressBar root, such as `data-key`;
 * its own configuration attributes stay protected.
 */
type ProgressBarRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
type ProgressBarProps = {
    /**
     * Work done so far, from 0 to `max`. Omit it for indeterminate progress
     * (work whose size is unknown), which animates instead.
     */
    value?: number;
    /** The amount that means done (default 1). */
    max?: number;
    /**
     * Spoken progress in place of the percentage, such as "3 of 12 files". With
     * `showValue` it is also the visible text.
     */
    valueText?: string;
    /** Show the value (or `valueText`) at the end of the label row. */
    showValue?: boolean;
    tone?: ProgressTone;
    size?: ProgressBarSize;
    /**
     * Drop the shared block-content inset (the transparent 1px border and 8px
     * padding) so the bar sits on its parent's content edge, like `Text flush`.
     * Use it when the parent already owns that inset, so a sibling `Row` or
     * flush `Text` shares the bar's text column.
     */
    flush?: boolean;
    id?: string;
    rootAttributes?: ProgressBarRootAttributes;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
} & ({
    /** A visible label above the bar that also names it. */
    label: string;
    ariaLabel?: never;
} | {
    label?: never;
    /** The bar's accessible name when it shows no visible label. */
    ariaLabel: string;
});
/**
 * A linear progress indicator on the native `<progress>` element: determinate
 * (`value` of `max`) or indeterminate (no `value`, an animated sweep), named
 * by a visible `label` or an `ariaLabel`, toned, and in two track sizes. The
 * native element carries the progressbar role and its value to assistive
 * technology; `valueText` replaces the spoken percentage.
 */
declare function ProgressBar({ value, max, valueText, showValue, label, ariaLabel, tone, size, flush, id, rootAttributes, className, slot, }: ProgressBarProps): kerfjs.SafeHtml;

export { ProgressBar, type ProgressBarProps, type ProgressBarRootAttributes, type ProgressBarSize, type ProgressTone };
```

## `@kerfjs/ui/progress-ring`

```ts
import * as kerfjs from 'kerfjs';
import { ProgressTone } from './progress-bar.js';

/**
 * The ring's diameter: `small` (16px) sits in a line of text, `medium` (24px,
 * the default) beside an icon in a row or toolbar, and `large` (40px) on its
 * own.
 */
type ProgressRingSize = 'small' | 'medium' | 'large';
/**
 * Application `data-*` identity on the ProgressRing root, such as `data-key`;
 * its own configuration attributes stay protected.
 */
type ProgressRingRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
interface ProgressRingProps {
    /**
     * Work done so far, from 0 to `max`. Omit it for indeterminate progress,
     * which spins a short arc instead.
     */
    value?: number;
    /** The amount that means done (default 1). */
    max?: number;
    /** The ring's accessible name, such as "Claim time remaining". */
    label: string;
    /** Spoken progress in place of the percentage, such as "12 minutes left". */
    valueText?: string;
    tone?: ProgressTone;
    size?: ProgressRingSize;
    id?: string;
    rootAttributes?: ProgressRingRootAttributes;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A circular progress indicator: an SVG track and arc, determinate (`value`
 * of `max`, filling clockwise from the top) or indeterminate (no `value`, a
 * spinning arc), sized to sit inline in text, a row, or a toolbar. It is a
 * `role="progressbar"` named by `label`, with `aria-valuenow` (as a
 * percentage) or `valueText`.
 */
declare function ProgressRing({ value, max, label, valueText, tone, size, id, rootAttributes, className, slot, }: ProgressRingProps): kerfjs.SafeHtml;

export { ProgressRing, type ProgressRingProps, type ProgressRingRootAttributes, type ProgressRingSize, ProgressTone };
```

## `@kerfjs/ui/gauge`

```ts
import * as kerfjs from 'kerfjs';
import { CssLength, CssColor } from './css-values.js';
import { ProgressTone } from './progress-bar.js';

/**
 * `full` draws ticks with the value and unit inside the dial, for a stats
 * tile or a standby display; `bare` draws only the arc, fill, and needle, for
 * chip height, and carries the value in its accessible name and hover title.
 */
type GaugeVariant = 'full' | 'bare';
/**
 * A consumer palette, such as dark red on black for a night display. Each
 * color is a typed `CssColor` from `uiColor()`, `colorVar()`, or
 * `fillColor()`; an omitted one keeps the tone's color.
 */
interface GaugeColors {
    /** The unfilled arc. */
    track?: CssColor;
    /** The filled arc from zero to the value. */
    fill?: CssColor;
    /** The needle and its hub. */
    needle?: CssColor;
    /** The value, unit, and ticks of a `full` gauge. */
    text?: CssColor;
}
/**
 * Application `data-*` identity on the Gauge root, such as `data-key`; its
 * own configuration attributes stay protected.
 */
type GaugeRootAttributes = Readonly<Record<`data-${string}`, string | undefined>>;
interface GaugeProps {
    /**
     * The reading, zero or more. A value above `max` pins the needle and fill
     * at the end of the scale while the text still shows the real value.
     */
    value: number;
    /** The end of the scale, such as the highest expected rate. */
    max: number;
    /** The gauge's accessible name, such as "Tokens per minute". */
    label: string;
    /**
     * The value as shown in a `full` dial and spoken, such as "1.2k"; defaults
     * to the value rounded to one decimal place.
     */
    valueText?: string;
    /** The unit under the value in a `full` dial, such as "tok/min". */
    unit?: string;
    variant?: GaugeVariant;
    tone?: ProgressTone;
    /**
     * The gauge's width as a typed `CssLength`; its height follows the dial.
     * Defaults to 88px for `full` and 40px for `bare`.
     */
    size?: CssLength;
    colors?: GaugeColors;
    id?: string;
    rootAttributes?: GaugeRootAttributes;
    className?: string;
    /** Native named-slot assignment when composed inside a web component. */
    slot?: string;
}
/**
 * A speedometer-style dial for a reading on a scale that is not progress,
 * such as a live rate: a track arc, a fill from zero to the value, and a
 * needle, scaled to `max`. `full` adds ticks and the value and unit inside
 * the dial; `bare` is the arc, fill, and needle alone, for chip height. It is
 * a `role="meter"` named by `label`, with the value and unit as
 * `aria-valuetext`. The needle and fill transition only when the value
 * changes, and hold still under reduced motion.
 */
declare function Gauge({ value, max, label, valueText, unit, variant, tone, size, colors, id, rootAttributes, className, slot, }: GaugeProps): kerfjs.SafeHtml;

export { Gauge, type GaugeColors, type GaugeProps, type GaugeRootAttributes, type GaugeVariant, ProgressTone };
```
