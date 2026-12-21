# Component Guide

## Shared interface

- `Brand`: original EventSphere mark and wordmark.
- `Button`, `StatusBadge`, `PageHeader`, `SectionHeading`: consistent actions, semantics, and hierarchy.
- `SearchField`, `MetricCard`, `EmptyState`, `Modal`, `DemoDataNote`: reusable product states and controls.
- `ThemeToggle`: cycles light, dark, and system preferences.
- `EventCard`: responsive public expo summary.

## Layouts

- `PublicLayout`: public navigation and footer.
- `AuthLayout`: reusable authentication presentation.
- `DashboardLayout`: role-specific navigation, responsive sidebar, top bar, user controls, and protected-route behavior.

## Feature components

- `FloorPlan`: shared organizer, exhibitor, and attendee rendering with drag, selection, reservation, search, zoom, legend, and accessible table modes.
- `ResourcePage`: reusable filtered collection interface for expos, applications, exhibitors, attendees, products, staff, registrations, and booths.
- `MessagesPage`: eligible conversation navigation, message thread, and local development send behavior.
- `NotificationsPage`: filters, read state, and mark-all behavior.

## Usage rules

Use semantic HTML, visible labels, keyboard-operable controls, text status in addition to color, and meaningful loading, empty, error, and success states. Presentation components must not call Axios directly.
