# Design Guidelines: IP-Restricted Testing Platform with Admin Panel

## Design Approach
**System Selected:** Material Design + Carbon Design hybrid
- Material Design for the testing interface (clear, accessible interactions)
- Carbon Design principles for the admin dashboard (data-dense, enterprise-grade)
- Rationale: This combines user-friendly test-taking experience with professional data management

## Core Design Principles
1. **Clarity Over Decoration** - Every element serves a functional purpose
2. **Scannable Data** - Information hierarchy optimized for quick comprehension
3. **Consistent Patterns** - Reduce cognitive load through predictable interfaces
4. **Accessibility First** - WCAG AA compliance across all interactions

## Typography System

**Font Stack:** 
- Primary: Inter (via Google Fonts CDN)
- Monospace: JetBrains Mono (for IP addresses, timestamps, IDs)

**Hierarchy:**
- Page Titles: text-3xl font-bold
- Section Headers: text-xl font-semibold
- Card Titles: text-lg font-medium
- Body Text: text-base font-normal
- Labels/Metadata: text-sm font-medium
- Helper Text: text-xs font-normal

## Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, 12, 16
- Micro spacing (icons, badges): p-2, gap-2
- Component padding: p-4, p-6
- Section spacing: py-8, py-12
- Page margins: p-8, p-16

**Container Strategy:**
- Admin Dashboard: Full-width with max-w-7xl centered
- Testing Interface: max-w-3xl centered for focus
- Data Tables: Full-width within container
- Forms: max-w-md for optimal completion

## Component Library

### Navigation (Admin Panel)
- **Sidebar Navigation:** Fixed left sidebar (w-64) with logo, main navigation links, user profile at bottom
- **Top Bar:** Sticky header with breadcrumbs, notifications icon, admin avatar
- **Mobile:** Collapsible hamburger menu with overlay

### Testing Interface Components
- **IP Verification Screen:** Centered card with status indicator (allowed/blocked)
- **Test Container:** Clean, distraction-free layout with progress indicator at top
- **Question Cards:** Elevated cards with clear question text, answer options with radio buttons or checkboxes
- **Submit Button:** Prominent, bottom-right fixed position with confirmation dialog

### Admin Dashboard Components

**Data Tables:**
- Sticky header row with sortable columns
- Row hover states for interactivity
- Pagination controls at bottom
- Filters/search bar above table
- Compact row height (h-12) for data density
- Action buttons (view, delete) aligned right in each row

**Stats Cards:**
- Grid layout: grid-cols-1 md:grid-cols-2 lg:grid-cols-4
- Icon + metric + label structure
- Subtle elevation with border
- Size: Consistent height (h-32)

**Result Details Panel:**
- Modal overlay or slide-out panel
- Header with test-taker IP and timestamp
- Tabbed interface for: Answers, Metrics, Timeline
- Scrollable content area with individual question review

### Forms
- **Input Fields:** Consistent height (h-12), clear labels above, error states below
- **Buttons:** Primary (solid), Secondary (outlined), Tertiary (text only)
- **Validation:** Inline error messages with icon indicators

### Status Indicators
- **IP Access Status:** Badge with icon (checkmark/x) + text
- **Test Completion:** Progress ring or linear bar
- **Result Status:** Color-coded badges (completed, in-progress, abandoned)

## Icons
**Library:** Heroicons (via CDN)
- Navigation: outline style
- Status indicators: solid style  
- Tables/actions: mini style (16px)

## Responsive Breakpoints
- Mobile: < 640px - Single column, hamburger nav, stacked cards
- Tablet: 640px-1024px - Two-column grids, collapsible sidebar
- Desktop: > 1024px - Full layout with persistent sidebar

## Animation Principles
**Minimal & Purposeful:**
- Page transitions: None (instant)
- Modal appearance: Fade in (150ms)
- Dropdown menus: Slide down (100ms)
- Loading states: Subtle spinner, no skeleton screens
- Table sorting: Instant, no animation

## Admin Dashboard Layout
```
┌─────────────────────────────────────────┐
│ Sidebar │    Top Bar (breadcrumbs)      │
│  (w-64) │                                │
│  Nav    │─────────────────────────────  │
│  Links  │  Stats Grid (4 cards)         │
│         │                                │
│         │  Recent Tests Table            │
│  User   │  (sortable, paginated)         │
│  Profile│                                │
└─────────────────────────────────────────┘
```

## Testing Interface Layout
```
┌───────────────────────────┐
│    Logo + Progress Bar    │
├───────────────────────────┤
│                           │
│   Question Card           │
│   (centered, max-w-3xl)   │
│                           │
│   Answer Options          │
│                           │
├───────────────────────────┤
│         [Submit] →        │
└───────────────────────────┘
```

## Key UX Patterns
- **IP Blocked State:** Full-screen centered message with support contact info
- **Empty States:** Illustrated placeholder with call-to-action when no data exists
- **Loading States:** Centered spinner for full page, inline for components
- **Confirmation Dialogs:** Modal overlay for destructive actions (delete results)
- **Toast Notifications:** Top-right corner for success/error feedback

## Images
No hero images needed - this is a functional application. Use icons and illustrated empty states only.