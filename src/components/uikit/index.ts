// Core: app-styled form controls and small primitives.
export { UiButton, type UiButtonProps, type UiButtonVariant } from "./core/button";
export {
  TextField,
  TextareaField,
  FieldChrome,
  type TextFieldProps,
  type TextareaFieldProps,
} from "./core/text-field";
export {
  Dropdown,
  type DropdownGroup,
  type DropdownOption,
  type DropdownProps,
} from "./core/dropdown";
export { SearchField, type SearchFieldProps } from "./core/search-field";
export { Pill, pillToneClass, type PillProps, type PillTone } from "./core/pill";
export { Avatar, type AvatarProps, type AvatarSize } from "./core/avatar";
export { FilterChip, type FilterChipProps } from "./core/filter-chip";

// Thematic: page-level building blocks shared across dashboard pages.
export { PageHeader, type PageHeaderProps } from "./thematic/page-header";
export { Panel, type PanelProps } from "./thematic/panel";
export { StatCard, type StatCardProps } from "./thematic/stat-card";
export { EmptyState, type EmptyStateProps } from "./thematic/empty-state";
export {
  QueryErrorAlert,
  type QueryErrorAlertProps,
} from "./thematic/query-error-alert";
export { MeterBar, type MeterBarProps } from "./thematic/meter-bar";
