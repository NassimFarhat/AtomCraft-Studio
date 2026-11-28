/**
 * Hand-written registry overrides.
 *
 * Only what the type declarations cannot express lives here: the Atomic Design
 * level, a functional category, friendly descriptions, good example content and
 * structural rules for compound components. Anything missing still works with
 * automatic generic controls, so a component added in a future package version
 * appears in the Studio without touching this file.
 */
import type { AtomicLevel, ExampleNode, PropValue } from "../types.js";

/** Shorthand for building example trees. */
const n = (
  component: string,
  props?: Record<string, PropValue>,
  children?: (ExampleNode | string)[],
): ExampleNode => ({
  component,
  ...(props ? { props } : {}),
  ...(children ? { children } : {}),
});

/** Atomic Design level per component. Compound parts inherit their root's level. */
export const LEVELS: Record<
  Exclude<AtomicLevel, "other">,
  readonly string[]
> = {
  atom: [
    "Avatar",
    "Badge",
    "Button",
    "Checkbox",
    "Chip",
    "Code",
    "ColorSwatch",
    "Divider",
    "Heading",
    "Icon",
    "IconButton",
    "Image",
    "Input",
    "Kbd",
    "Label",
    "Link",
    "Logo",
    "Meter",
    "Progress",
    "ProgressBar",
    "ProgressCircle",
    "Radio",
    "Separator",
    "Skeleton",
    "Slider",
    "SliderRange",
    "Spinner",
    "StatusDot",
    "Switch",
    "Tag",
    "Text",
    "Textarea",
    "Toggle",
    "VisuallyHidden",
    "SkipLink",
    "ValidationMessage",
  ],
  molecule: [
    "Accordion",
    "Alert",
    "AvatarGroup",
    "Banner",
    "Breadcrumb",
    "ButtonGroup",
    "Calendar",
    "Callout",
    "Card",
    "CardAction",
    "CheckboxGroup",
    "Collapsible",
    "ColorInput",
    "ColorPicker",
    "Combobox",
    "CodeBlock",
    "ContextMenu",
    "CopyButton",
    "CustomSelect",
    "DataCard",
    "DataList",
    "DatePicker",
    "DateRangePicker",
    "DateTimePicker",
    "DescriptionList",
    "Disclosure",
    "DropdownMenu",
    "EmptyState",
    "ErrorState",
    "ErrorSummary",
    "Field",
    "FileUpload",
    "FormDescription",
    "HoverCard",
    "InputGroup",
    "KPI",
    "ListItem",
    "LoadingOverlay",
    "LocaleSwitcher",
    "Menu",
    "Message",
    "MultiSelect",
    "NumberInput",
    "OfflineIndicator",
    "OTPInput",
    "Pagination",
    "PaginationControls",
    "PasswordInput",
    "PhoneInput",
    "PinInput",
    "Popover",
    "PriceDisplay",
    "ProgressOverlay",
    "PromptInput",
    "QuantityInput",
    "RadioGroup",
    "Rating",
    "SearchField",
    "SegmentedControl",
    "Select",
    "SelectMenu",
    "SplitButton",
    "Stat",
    "StatCard",
    "Stepper",
    "Tabs",
    "TagInput",
    "ThemeSwitcher",
    "TimePicker",
    "Toast",
    "ToggleGroup",
    "Tooltip",
  ],
  organism: [
    "ActivityFeed",
    "Agenda",
    "AlertDialog",
    "AppBar",
    "BottomNavigation",
    "Carousel",
    "Chart",
    "Chat",
    "CommandPalette",
    "CommentsThread",
    "ConfirmationDialog",
    "DataTable",
    "DataTableToolbar",
    "Dialog",
    "Drawer",
    "EventCalendar",
    "FileManager",
    "FilterBar",
    "Footer",
    "Form",
    "FormActions",
    "FormSection",
    "Header",
    "Kanban",
    "Map",
    "MapView",
    "MultiStepForm",
    "NavigationMenu",
    "NavigationRail",
    "NavItem",
    "NotificationCenter",
    "OnboardingTour",
    "PricingTable",
    "RichTextEditor",
    "Scheduler",
    "Sheet",
    "Sidebar",
    "SidebarProvider",
    "Table",
    "TableColumnVisibility",
    "TableEmptyState",
    "TableToolbar",
    "Timeline",
    "Toaster",
    "TreeView",
    "Wizard",
  ],
  layout: [
    "AspectRatio",
    "Container",
    "Flex",
    "Grid",
    "ResizablePanel",
    "ScrollArea",
    "Stack",
  ],
  template: ["AppShell"],
};

/** Functional category, for the explorer's second filter. */
export const CATEGORIES: Record<string, readonly string[]> = {
  Actions: [
    "Button",
    "IconButton",
    "Toggle",
    "ToggleGroup",
    "ButtonGroup",
    "SplitButton",
    "CopyButton",
    "Link",
  ],
  Typography: [
    "Text",
    "Heading",
    "Label",
    "Code",
    "CodeBlock",
    "Kbd",
    "VisuallyHidden",
    "ValidationMessage",
    "Divider",
    "Separator",
  ],
  Forms: [
    "Input",
    "Textarea",
    "Checkbox",
    "Radio",
    "RadioGroup",
    "Switch",
    "Slider",
    "Field",
    "InputGroup",
    "SearchField",
    "PasswordInput",
    "NumberInput",
    "PhoneInput",
    "OTPInput",
    "PinInput",
    "Select",
    "SelectMenu",
    "CustomSelect",
    "Combobox",
    "MultiSelect",
    "TagInput",
    "CheckboxGroup",
    "SegmentedControl",
    "DatePicker",
    "DateRangePicker",
    "DateTimePicker",
    "TimePicker",
    "ColorInput",
    "ColorPicker",
    "FileUpload",
    "Rating",
    "QuantityInput",
    "PromptInput",
    "Form",
    "FormSection",
    "FormActions",
    "FormDescription",
    "MultiStepForm",
    "Wizard",
    "ErrorSummary",
    "RichTextEditor",
    "FilterBar",
  ],
  Feedback: [
    "Alert",
    "Callout",
    "Banner",
    "Toast",
    "Toaster",
    "Spinner",
    "Skeleton",
    "Progress",
    "ProgressBar",
    "ProgressCircle",
    "ProgressOverlay",
    "LoadingOverlay",
    "Meter",
    "StatusDot",
    "EmptyState",
    "ErrorState",
    "OfflineIndicator",
    "NotificationCenter",
  ],
  "Data display": [
    "Avatar",
    "AvatarGroup",
    "Badge",
    "Chip",
    "Tag",
    "Image",
    "Icon",
    "Logo",
    "ColorSwatch",
    "Card",
    "CardAction",
    "DataCard",
    "DataList",
    "DescriptionList",
    "KPI",
    "Stat",
    "StatCard",
    "ListItem",
    "PriceDisplay",
    "Message",
    "Chart",
    "Map",
    "MapView",
    "Timeline",
    "ActivityFeed",
    "DataTable",
    "DataTableToolbar",
    "Table",
    "TableColumnVisibility",
    "TableEmptyState",
    "TableToolbar",
    "TreeView",
    "Kanban",
    "Carousel",
    "CommentsThread",
    "Chat",
    "FileManager",
    "PricingTable",
  ],
  Navigation: [
    "Breadcrumb",
    "Pagination",
    "PaginationControls",
    "Stepper",
    "Tabs",
    "Header",
    "AppBar",
    "Sidebar",
    "SidebarProvider",
    "NavigationMenu",
    "NavigationRail",
    "BottomNavigation",
    "NavItem",
    "Footer",
    "SkipLink",
    "CommandPalette",
    "OnboardingTour",
    "ThemeSwitcher",
    "LocaleSwitcher",
  ],
  Overlays: [
    "Dialog",
    "AlertDialog",
    "ConfirmationDialog",
    "Sheet",
    "Drawer",
    "Popover",
    "Tooltip",
    "HoverCard",
    "Menu",
    "ContextMenu",
    "DropdownMenu",
  ],
  Disclosure: ["Accordion", "Collapsible", "Disclosure"],
  Scheduling: ["Calendar", "EventCalendar", "Scheduler", "Agenda"],
  Layout: [
    "Stack",
    "Flex",
    "Grid",
    "Container",
    "ScrollArea",
    "AspectRatio",
    "ResizablePanel",
    "AppShell",
  ],
  Utilities: [
    "AtomCraftProvider",
    "Portal",
    "Slot",
    "ListboxContent",
    "ListboxItems",
  ],
};

/** Components that are not offered in the Composition Studio palette. */
export const NOT_IN_PALETTE: readonly string[] = [
  "AtomCraftProvider",
  "Portal",
  "Slot",
  "ListboxContent",
  "ListboxItems",
  "SidebarTrigger",
  "Toaster",
];

export const SUMMARIES: Record<string, string> = {
  ActivityFeed:
    "A chronological list of events with a title, time and status tone.",
  BottomNavigation:
    "Primary navigation pinned to the bottom of the screen on phones.",
  Carousel:
    "Shows one slide at a time with previous and next controls and announcements.",
  Chart:
    "A bar or line chart for one series, with an accessible data table behind it.",
  Chat: "A message thread with an input to send new messages.",
  CommentsThread: "A list of comments with a form to add one.",
  DataList: "A list of items, each with a title, a description and a value.",
  DescriptionList: "Term and description pairs, in one to three columns.",
  FileManager:
    "Browse files and folders with open, download and delete actions.",
  FormDescription: "Helper text that explains a form or a section of it.",
  Kanban:
    "Columns of cards, with an accessible control to move a card between columns.",
  LoadingOverlay: "Covers content with a spinner while it loads.",
  Map: "A lightweight canvas that places labelled markers on an optional image.",
  MapView: "Same as Map: labelled markers on an optional image.",
  MultiStepForm:
    "A form split into steps with previous, next and complete actions.",
  NavigationRail: "Compact vertical navigation with icons, for wide screens.",
  NotificationCenter:
    "A list of notifications that can be marked read or dismissed.",
  OfflineIndicator:
    "Tells people when the connection drops and when it comes back.",
  OnboardingTour: "A guided series of steps that introduces an interface.",
  PaginationControls: "Previous, next and page buttons for paged content.",
  PricingTable: "Plans side by side with price, features and a call to action.",
  ProgressOverlay: "Covers content with a progress bar during a long task.",
  SkipLink: "A link, visible on focus, that jumps past repeated navigation.",
  TableToolbar: "Search, filters, actions and column visibility above a table.",
  Timeline: "Events in order along a line, with time and status tone.",
  ValidationMessage: "An inline warning or error message tied to a field.",
  Button:
    "The primary action control, in five variants, six tones and four sizes.",
  IconButton:
    "A square button that holds a single icon and always needs an accessible label.",
  Stack: "Lays out its children in a row or a column with a consistent gap.",
  Flex: "A flexible box with alignment, justification and wrapping controls.",
  Grid: "A responsive grid that fits as many columns as the minimum item width allows.",
  Container: "Centers content and limits its maximum width.",
  Card: "A surface that groups related content with an optional header and footer.",
  Tabs: "Switches between related panels with an arrow-key navigable tab list.",
  Accordion: "Vertically stacked sections that expand and collapse.",
  Dialog: "A modal window that traps focus and returns it on close.",
  AlertDialog: "A dialog for confirmations that need an explicit decision.",
  Sheet: "A panel that slides in from an edge of the screen.",
  Popover: "A floating panel anchored to a trigger.",
  Tooltip: "A short hint shown on hover and keyboard focus.",
  DropdownMenu: "A menu of actions opened from a trigger, with roving focus.",
  Field:
    "Wraps a control with a label, description, hint and error message wired by id.",
  Input: "A single-line text input.",
  Select: "A native browser select. Use SelectMenu for icons and descriptions.",
  SelectMenu:
    "A custom select with options that can carry icons and descriptions.",
  Table: "Semantic table parts with density and striping options.",
  DataTable:
    "A sortable, searchable, paginated data grid driven by columns and rows.",
  Alert: "Inline feedback for a status or a result.",
  Badge: "A compact label for a status or a count.",
  Avatar:
    "A user image with an initials fallback and an optional presence status.",
  AppShell:
    "The page template: header, sidebar and main region wired together.",
  AtomCraftProvider:
    "Scopes theme, density, shape, contrast, locale and direction to its subtree.",
};

const people = [
  { id: "1", name: "Ada Lovelace", role: "Engineer", status: "Active" },
  { id: "2", name: "Grace Hopper", role: "Admiral", status: "Active" },
  { id: "3", name: "Alan Turing", role: "Researcher", status: "Away" },
] as PropValue;

/** Good example content, used by the explorer, the palette and the AI as a starting point. */
export const EXAMPLES: Record<string, ExampleNode> = {
  Button: n("Button", { variant: "solid", tone: "primary" }, ["Save changes"]),
  IconButton: n("IconButton", { label: "Add item", variant: "soft" }, [
    n("IconPlus"),
  ]),
  Toggle: n("Toggle", {}, ["Bold"]),
  Link: n("Link", { href: "#" }, ["Read the documentation"]),
  Text: n("Text", {}, ["The quick brown fox jumps over the lazy dog."]),
  Heading: n("Heading", { level: 2 }, ["Section heading"]),
  Label: n("Label", {}, ["Email address"]),
  Input: n("Input", {
    placeholder: "you@example.com",
    "aria-label": "Email address",
  }),
  Textarea: n("Textarea", {
    placeholder: "Write a short message",
    rows: 3,
    "aria-label": "Message",
  }),
  Checkbox: n("Checkbox", { "aria-label": "Accept the terms" }),
  Radio: n("Radio", { "aria-label": "Option", name: "option" }),
  Switch: n("Switch", { "aria-label": "Enable notifications" }),
  Badge: n("Badge", { tone: "success" }, ["Active"]),
  Chip: n("Chip", {}, ["Design"]),
  Tag: n("Tag", {}, ["Release"]),
  Avatar: n("Avatar", { name: "Ada Lovelace" }),
  AvatarGroup: n("AvatarGroup", {}, [
    n("Avatar", { name: "Ada Lovelace" }),
    n("Avatar", { name: "Grace Hopper" }),
    n("Avatar", { name: "Alan Turing" }),
  ]),
  Code: n("Code", {}, ["npm install @atomscraft/react"]),
  Kbd: n("Kbd", {}, ["Ctrl K"]),
  Icon: n("Icon", { name: "Sparkles", label: "Sparkles" }),
  Spinner: n("Spinner", { label: "Loading" }),
  Skeleton: n("Skeleton", { width: "12rem", height: "1rem" }),
  Progress: n("Progress", { value: 60, "aria-label": "Upload progress" }),
  ProgressBar: n("ProgressBar", { value: 60, "aria-label": "Upload progress" }),
  ProgressCircle: n("ProgressCircle", {
    value: 60,
    showValue: true,
    "aria-label": "Upload progress",
  }),
  Meter: n("Meter", { value: 60, "aria-label": "Storage used" }),
  Separator: n("Separator"),
  Divider: n("Divider"),
  Logo: n("Logo", {}, ["AtomCraft"]),
  StatusDot: n("StatusDot", { status: "online", label: "Online" }),
  ColorSwatch: n("ColorSwatch", { color: "#6366f1", label: "Indigo" }),
  Stack: n("Stack", { gap: "3" }, [
    n("Heading", { level: 3 }, ["Welcome back"]),
    n("Text", {}, ["Pick up where you left off."]),
    n("Button", { variant: "solid", tone: "primary" }, ["Continue"]),
  ]),
  Flex: n("Flex", { gap: "3", align: "center" }, [
    n("Avatar", { name: "Ada Lovelace" }),
    n("Text", {}, ["Ada Lovelace"]),
  ]),
  Grid: n("Grid", { gap: "3", minItemWidth: "10rem" }, [
    n("Card", {}, [n("CardContent", {}, ["One"])]),
    n("Card", {}, [n("CardContent", {}, ["Two"])]),
    n("Card", {}, [n("CardContent", {}, ["Three"])]),
  ]),
  Container: n("Container", { size: "md" }, [
    n("Text", {}, ["Content centered in a container."]),
  ]),
  ScrollArea: n("ScrollArea", { orientation: "vertical" }, [
    n("Text", {}, ["Scrollable content lives here."]),
  ]),
  AspectRatio: n("AspectRatio", { ratio: 1.78 }, [n("Text", {}, ["16:9"])]),
  ResizablePanel: n("ResizablePanel", { axis: "inline" }, [
    n("Text", {}, ["Drag the edge to resize."]),
  ]),
  Card: n("Card", { variant: "outline" }, [
    n("CardHeader", {}, [
      n("CardTitle", {}, ["Project Atlas"]),
      n("CardDescription", {}, ["Updated two hours ago"]),
    ]),
    n("CardContent", {}, ["A short summary of the project and what is next."]),
    n("CardFooter", {}, [n("Button", { variant: "outline" }, ["Open"])]),
  ]),
  Tabs: n("Tabs", { defaultValue: "overview" }, [
    n("TabsList", {}, [
      n("TabsTrigger", { value: "overview" }, ["Overview"]),
      n("TabsTrigger", { value: "usage" }, ["Usage"]),
    ]),
    n("TabsContent", { value: "overview" }, ["What the component is for."]),
    n("TabsContent", { value: "usage" }, ["How and when to use it."]),
  ]),
  Accordion: n("Accordion", { type: "single", collapsible: true }, [
    n("AccordionItem", { value: "a" }, [
      n("AccordionTrigger", {}, ["What is AtomCraft?"]),
      n("AccordionContent", {}, ["An accessible React design system."]),
    ]),
    n("AccordionItem", { value: "b" }, [
      n("AccordionTrigger", {}, ["Is it themeable?"]),
      n("AccordionContent", {}, [
        "Yes: modes, themes, density, shape and contrast.",
      ]),
    ]),
  ]),
  Collapsible: n("Collapsible", {}, [
    n("CollapsibleTrigger", {}, ["Show details"]),
    n("CollapsibleContent", {}, ["Hidden until opened."]),
  ]),
  Disclosure: n("Disclosure", {}, [
    n("CollapsibleTrigger", {}, ["Show details"]),
    n("CollapsibleContent", {}, ["Hidden until opened."]),
  ]),
  Breadcrumb: n("Breadcrumb", {}, [
    n("BreadcrumbItem", {}, [n("BreadcrumbLink", { href: "#" }, ["Home"])]),
    n("BreadcrumbItem", {}, [
      n("BreadcrumbLink", { href: "#" }, ["Components"]),
    ]),
    n("BreadcrumbItem", {}, [n("BreadcrumbPage", {}, ["Button"])]),
  ]),
  Dialog: n("Dialog", {}, [
    n("DialogTrigger", {}, [n("Button", {}, ["Open dialog"])]),
    n("DialogContent", { size: "md" }, [
      n("DialogHeader", {}, [
        n("DialogTitle", {}, ["Invite a teammate"]),
        n("DialogDescription", {}, ["They will receive an email invitation."]),
      ]),
      n("DialogBody", {}, ["Invitations expire after seven days."]),
      n("DialogFooter", {}, [
        n("DialogClose", {}, [n("Button", { variant: "outline" }, ["Close"])]),
      ]),
    ]),
  ]),
  AlertDialog: n("AlertDialog", {}, [
    n("AlertDialogTrigger", {}, [
      n("Button", { tone: "danger", variant: "outline" }, ["Delete project"]),
    ]),
    n("AlertDialogContent", {
      title: "Delete this project?",
      description: "This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      tone: "danger",
    }),
  ]),
  ConfirmationDialog: n("ConfirmationDialog", {}, [
    n("ConfirmationDialogTrigger", {}, [n("Button", {}, ["Publish"])]),
    n("ConfirmationDialogContent", {
      title: "Publish changes?",
      description: "Everyone with the link will see them.",
      confirmLabel: "Publish",
      cancelLabel: "Cancel",
    }),
  ]),
  Sheet: n("Sheet", {}, [
    n("SheetTrigger", {}, [
      n("Button", { variant: "outline" }, ["Open sheet"]),
    ]),
    n("SheetContent", { side: "end" }, [
      n("SheetHeader", {}, [
        n("SheetTitle", {}, ["Filters"]),
        n("SheetDescription", {}, ["Narrow down the results."]),
      ]),
      n("SheetBody", {}, ["Filter controls go here."]),
      n("SheetFooter", {}, [n("SheetClose", {}, [n("Button", {}, ["Done"])])]),
    ]),
  ]),
  Drawer: n("Drawer", {}, [
    n("DrawerTrigger", {}, [
      n("Button", { variant: "outline" }, ["Open drawer"]),
    ]),
    n("DrawerContent", { side: "start" }, [
      n("DrawerHeader", {}, [
        n("DrawerTitle", {}, ["Navigation"]),
        n("DrawerDescription", {}, ["Jump to a section."]),
      ]),
      n("DrawerBody", {}, ["Links go here."]),
      n("DrawerFooter", {}, [
        n("DrawerClose", {}, [n("Button", {}, ["Close"])]),
      ]),
    ]),
  ]),
  Popover: n("Popover", {}, [
    n("PopoverTrigger", {}, [
      n("Button", { variant: "outline" }, ["Open popover"]),
    ]),
    n("PopoverContent", { "aria-label": "Details" }, [
      "A floating panel anchored to its trigger.",
    ]),
  ]),
  Tooltip: n("Tooltip", { content: "Saves your changes" }, [
    n("Button", { variant: "outline" }, ["Hover or focus me"]),
  ]),
  HoverCard: n(
    "HoverCard",
    { label: "Profile preview", content: "Ada Lovelace, Engineer" },
    [n("Link", { href: "#" }, ["@ada"])],
  ),
  DropdownMenu: n("DropdownMenu", {}, [
    n("DropdownMenuTrigger", {}, [
      n("Button", { variant: "outline" }, ["Actions"]),
    ]),
    n("DropdownMenuContent", {}, [
      n("DropdownMenuLabel", {}, ["Account"]),
      n("DropdownMenuItem", {}, ["Profile"]),
      n("DropdownMenuItem", {}, ["Settings"]),
      n("DropdownMenuSeparator"),
      n("DropdownMenuItem", { tone: "danger" }, ["Sign out"]),
    ]),
  ]),
  Menu: n("Menu", {}, [
    n("MenuTrigger", {}, [n("Button", { variant: "outline" }, ["Menu"])]),
    n("MenuContent", {}, [
      n("MenuLabel", {}, ["Edit"]),
      n("MenuItem", {}, ["Copy"]),
      n("MenuItem", {}, ["Paste"]),
      n("MenuSeparator"),
      n("MenuItem", { tone: "danger" }, ["Delete"]),
    ]),
  ]),
  ContextMenu: n("ContextMenu", {}, [
    n("ContextMenuTrigger", {}, [
      n("Card", { variant: "outline" }, [
        n("CardContent", {}, ["Right-click this card"]),
      ]),
    ]),
    n("ContextMenuContent", {}, [
      n("ContextMenuItem", {}, ["Rename"]),
      n("ContextMenuItem", {}, ["Duplicate"]),
    ]),
  ]),
  Field: n("Field", { label: "Email", description: "We never share it." }, [
    n("Input", { type: "email", placeholder: "you@example.com" }),
  ]),
  InputGroup: n("InputGroup", { start: "https://" }, [
    n("Input", { "aria-label": "Website", placeholder: "example.com" }),
  ]),
  SearchField: n("SearchField", {
    placeholder: "Search components",
    "aria-label": "Search",
  }),
  PasswordInput: n("PasswordInput", { "aria-label": "Password" }),
  NumberInput: n("NumberInput", {
    decreaseLabel: "Decrease",
    increaseLabel: "Increase",
    defaultValue: 1,
    "aria-label": "Quantity",
  }),
  QuantityInput: n("QuantityInput", {
    decreaseLabel: "Decrease",
    increaseLabel: "Increase",
    defaultValue: 1,
    "aria-label": "Quantity",
  }),
  Select: n("Select", { "aria-label": "Plan" }, [
    n("option", { value: "free" }, ["Free"]),
    n("option", { value: "pro" }, ["Pro"]),
  ]),
  RadioGroup: n("RadioGroup", { label: "Plan", defaultValue: "free" }, [
    n("RadioGroupItem", { value: "free", label: "Free" }),
    n("RadioGroupItem", { value: "pro", label: "Pro" }),
  ]),
  Table: n("Table", { striped: true }, [
    n("TableCaption", {}, ["Team members"]),
    n("TableHeader", {}, [
      n("TableRow", {}, [
        n("TableHead", {}, ["Name"]),
        n("TableHead", {}, ["Role"]),
      ]),
    ]),
    n("TableBody", {}, [
      n("TableRow", {}, [
        n("TableCell", {}, ["Ada Lovelace"]),
        n("TableCell", {}, ["Engineer"]),
      ]),
      n("TableRow", {}, [
        n("TableCell", {}, ["Grace Hopper"]),
        n("TableCell", {}, ["Admiral"]),
      ]),
    ]),
  ]),
  DataTable: n("DataTable", {
    caption: "Team members",
    columns: [
      { key: "name", header: "Name", sortable: true },
      { key: "role", header: "Role" },
      { key: "status", header: "Status" },
    ],
    rows: people,
    searchable: true,
  }),
  Alert: n("Alert", { tone: "info", title: "Heads up" }, [
    "Your trial ends in three days.",
  ]),
  Callout: n("Callout", { tone: "success", title: "All set" }, [
    "Your changes were saved.",
  ]),
  Banner: n("Banner", { tone: "primary", title: "New release" }, [
    "Version 0.3 is available.",
  ]),
  EmptyState: n("EmptyState", {
    title: "No projects yet",
    description: "Create your first project to get started.",
  }),
  ErrorState: n("ErrorState", { title: "Something went wrong" }, [
    "We could not load this page.",
  ]),
  Stat: n("Stat", {
    label: "Active users",
    value: "12,480",
    trend: "up",
    delta: "+4.2%",
  }),
  StatCard: n("StatCard", {
    label: "Revenue",
    value: "$48.2k",
    trend: "up",
    delta: "+8%",
  }),
  KPI: n("KPI", { label: "Conversion", value: "3.4%", trend: "flat" }),
  DataCard: n("DataCard", {
    title: "Storage",
    value: "64 GB",
    description: "of 100 GB",
  }),
  PriceDisplay: n("PriceDisplay", { amount: 10, currency: "USD" }),
  Rating: n("Rating", { label: "Rating", defaultValue: 4 }),
  Pagination: n("Pagination", { totalPages: 8, defaultPage: 3 }),
  Stepper: n("Stepper", {
    label: "Checkout progress",
    currentStep: 1,
    steps: [
      { id: "cart", label: "Cart" },
      { id: "details", label: "Details" },
      { id: "pay", label: "Payment" },
    ],
  }),
  SegmentedControl: n("SegmentedControl", {
    label: "View",
    defaultValue: "grid",
    options: [
      { value: "grid", label: "Grid" },
      { value: "list", label: "List" },
    ],
  }),
  ToggleGroup: n("ToggleGroup", {
    label: "Text style",
    type: "multiple",
    options: [
      { value: "bold", label: "Bold" },
      { value: "italic", label: "Italic" },
    ],
  }),
  CodeBlock: n("CodeBlock", {
    code: "npm install @atomscraft/react @atomscraft/css",
    language: "bash",
    copyable: true,
  }),
  CopyButton: n(
    "CopyButton",
    { value: "npm install @atomscraft/react", label: "Copy install command" },
    ["Copy"],
  ),
  Sidebar: n("SidebarProvider", {}, [
    n("Sidebar", { label: "Main navigation" }, [
      n("SidebarHeader", {}, [n("Logo", {}, ["AtomCraft"])]),
      n("SidebarContent", {}, [
        n("SidebarGroup", { label: "Workspace" }, [
          n("SidebarItem", { active: true }, ["Overview"]),
          n("SidebarItem", {}, ["Projects"]),
        ]),
      ]),
    ]),
  ]),
  Form: n("Form", { layout: "stack" }, [
    n("FormSection", { title: "Profile" }, [
      n("Field", { label: "Name" }, [
        n("Input", { placeholder: "Ada Lovelace" }),
      ]),
      n("Field", { label: "Email" }, [
        n("Input", { type: "email", placeholder: "ada@example.com" }),
      ]),
    ]),
    n("FormActions", { align: "end" }, [
      n("Button", { variant: "outline" }, ["Cancel"]),
      n("Button", { type: "submit" }, ["Save"]),
    ]),
  ]),
  AppShell: n("AppShell", { header: "AtomCraft", sidebar: "Navigation" }, [
    n("Text", {}, ["Main content goes here."]),
  ]),
  AtomCraftProvider: n(
    "AtomCraftProvider",
    { theme: "indigo", mode: "light" },
    [n("Button", {}, ["Themed button"])],
  ),
  Header: n("Header", { brand: "AtomCraft", navLabel: "Primary" }),
  Footer: n("Footer", {
    label: "Footer",
    copyright: "AtomCraft",
    links: [
      { id: "docs", href: "#", label: "Docs" },
      { id: "github", href: "#", label: "GitHub" },
    ],
  }),
  FormActions: n("FormActions", { align: "end" }, [
    n("Button", { variant: "outline" }, ["Cancel"]),
    n("Button", {}, ["Save"]),
  ]),
};

/** HTML elements that components need as children and that the library does not wrap. */
export const INTRINSIC_COMPONENTS = [
  {
    name: "option",
    summary:
      "A native option inside Select. Intrinsic HTML element, not an AtomCraft component.",
    props: [
      { name: "value", kind: "string", required: true },
      { name: "disabled", kind: "boolean", required: false },
    ],
    requiredParent: ["Select", "optgroup"],
  },
  {
    name: "optgroup",
    summary:
      "A native option group inside Select. Intrinsic HTML element, not an AtomCraft component.",
    props: [{ name: "label", kind: "string", required: true }],
    requiredParent: ["Select"],
    allowedChildren: ["option"],
  },
] as const;

/** Structural rules for compound components: which children a parent accepts. */
export const ALLOWED_CHILDREN: Record<string, readonly string[]> = {
  Tabs: ["TabsList", "TabsContent"],
  TabsList: ["TabsTrigger"],
  Accordion: ["AccordionItem"],
  AccordionItem: ["AccordionTrigger", "AccordionContent"],
  Breadcrumb: ["BreadcrumbItem"],
  BreadcrumbItem: ["BreadcrumbLink", "BreadcrumbPage"],
  Dialog: ["DialogTrigger", "DialogContent"],
  AlertDialog: ["AlertDialogTrigger", "AlertDialogContent"],
  ConfirmationDialog: [
    "ConfirmationDialogTrigger",
    "ConfirmationDialogContent",
  ],
  Sheet: ["SheetTrigger", "SheetContent"],
  Drawer: ["DrawerTrigger", "DrawerContent"],
  Popover: ["PopoverTrigger", "PopoverContent"],
  DropdownMenu: ["DropdownMenuTrigger", "DropdownMenuContent"],
  Menu: ["MenuTrigger", "MenuContent"],
  ContextMenu: ["ContextMenuTrigger", "ContextMenuContent"],
  Collapsible: ["CollapsibleTrigger", "CollapsibleContent"],
  Disclosure: ["CollapsibleTrigger", "CollapsibleContent"],
  RadioGroup: ["RadioGroupItem"],
  Table: ["TableCaption", "TableHeader", "TableBody", "TableFooter"],
  TableHeader: ["TableRow"],
  TableBody: ["TableRow"],
  TableFooter: ["TableRow"],
  TableRow: ["TableHead", "TableCell"],
  AvatarGroup: ["Avatar"],
  Select: ["option", "optgroup"],
};

/** Extra roots a part may live under, when its name does not reveal them. */
export const EXTRA_PARENTS: Record<string, readonly string[]> = {
  CollapsibleTrigger: ["Collapsible", "Disclosure"],
  CollapsibleContent: ["Collapsible", "Disclosure"],
};

/** Describes a compound part from its name, e.g. `CardHeader` -> "The header area of Card." */
export const PART_ROLES: Record<string, string> = {
  Header: "The header area of",
  Footer: "The footer area of",
  Content: "The content of",
  Body: "The main body of",
  Title: "The title of",
  Description: "The supporting text of",
  Trigger: "The element that opens or toggles",
  Close: "The element that closes",
  Item: "One item of",
  List: "The list that holds the triggers of",
  Label: "A label inside",
  Separator: "A divider between groups of",
  Group: "A labelled group inside",
  Action: "An action slot of",
  Caption: "The caption of",
  Row: "One row of",
  Cell: "One cell of",
  Head: "One header cell of",
  Link: "A link inside",
  Page: "The current page entry of",
  CheckboxItem: "A checkable item of",
  RadioItem: "A single-choice item of",
};

/** Library props that the Studio supplies itself and never exposes as controls. */
export const HIDDEN_PROPS: readonly string[] = ["asChild", "className"];
