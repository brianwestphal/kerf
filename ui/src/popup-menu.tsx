// Public package entry; implementation is grouped by component ownership.
export {
  closedPopupMenuRoot,
  closePopupMenu,
  isPopupMenuOpen,
  openPopupMenu,
  openPopupMenuAt,
  PopupMenu,
  type PopupMenuAnchor,
  type PopupMenuDivider,
  type PopupMenuElement,
  type PopupMenuEmphasis,
  type PopupMenuEntry,
  type PopupMenuHeading,
  type PopupMenuItem,
  type PopupMenuPlacement,
  type PopupMenuProps,
  type PopupMenuRadioItem,
  type PopupMenuSize,
} from './components/actions/popup-menu/popup-menu.js';
export {
  type ContextMenuOpener,
  type ContextMenuOrigin,
  wireContextMenuTrigger,
} from './components/actions/popup-menu/wiring/wire-context-menu-trigger.js';
