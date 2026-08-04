/**
 * Every component, under the name it is registered as.
 *
 * The plugin and the named exports both read from this one list, so
 * `<WsuButton>` in a Blade-style global registration and `import { Button }`
 * in an SFC can never end up pointing at different components.
 */

/* Tier 1: the WSU chrome. */
export { default as AppShell } from './AppShell.vue'
export { default as AppBar } from './AppBar.vue'
export { default as AppSearch } from './AppSearch.vue'
export { default as Masthead } from './Masthead.vue'
export { default as EnvRibbon } from './EnvRibbon.vue'
export { default as Sidebar } from './Sidebar.vue'
export { default as SidebarNav } from './SidebarNav.vue'
export { default as Breadcrumbs } from './Breadcrumbs.vue'
export { default as PageHeader } from './PageHeader.vue'
export { default as Footer } from './Footer.vue'
export { default as UniversityFooter } from './UniversityFooter.vue'
export { default as SkipLink } from './SkipLink.vue'
export { default as Icon } from './Icon.vue'
export { default as OfficialHeader } from './OfficialHeader.vue'
export { default as OfficialFooter } from './OfficialFooter.vue'

/* Tier 2: application components. */
export { default as Accordion } from './Accordion.vue'
export { default as Alert } from './Alert.vue'
export { default as Avatar } from './Avatar.vue'
export { default as Badge } from './Badge.vue'
export { default as Browser } from './Browser.vue'
export { default as Button } from './Button.vue'
export { default as Chat } from './Chat.vue'
export { default as CodeBlock } from './CodeBlock.vue'
export { default as Countdown } from './Countdown.vue'
export { default as Kbd } from './Kbd.vue'
export { default as Loading } from './Loading.vue'
export { default as Card } from './Card.vue'
export { default as Carousel } from './Carousel.vue'
export { default as DataTable } from './DataTable.vue'
export { default as Dialog } from './Dialog.vue'
export { default as Divider } from './Divider.vue'
export { default as EmptyState } from './EmptyState.vue'
export { default as Pagination } from './Pagination.vue'
export { default as Phone } from './Phone.vue'
export { default as Progress } from './Progress.vue'
export { default as Skeleton } from './Skeleton.vue'
export { default as Stat } from './Stat.vue'
export { default as StatusDot } from './StatusDot.vue'
export { default as Tabs } from './Tabs.vue'
export { default as Terminal } from './Terminal.vue'
export { default as TextRotate } from './TextRotate.vue'
export { default as Timeline } from './Timeline.vue'
export { default as Toast } from './Toast.vue'
export { default as Toasts } from './Toasts.vue'
export { default as Window } from './Window.vue'

/* The form set. */
export { default as Checkbox } from './Checkbox.vue'
export { default as ErrorSummary } from './ErrorSummary.vue'
export { default as Input } from './Input.vue'
export { default as Radio } from './Radio.vue'
export { default as RadioGroup } from './RadioGroup.vue'
export { default as Select } from './Select.vue'
export { default as Textarea } from './Textarea.vue'
