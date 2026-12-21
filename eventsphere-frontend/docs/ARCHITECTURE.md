# EventSphere Frontend Architecture

## Purpose

The frontend is organized so that the user interface, mock behavior, and future Express API can evolve independently. Page components consume domain-level services and normalized models rather than MongoDB documents or ad hoc HTTP responses.

## Runtime layers

1. Routes and layouts select the public, authentication, organizer, exhibitor, or attendee shell.
2. Pages coordinate feature components and local interactions.
3. Shared UI components enforce the visual language, states, and accessibility conventions.
4. Domain services decide between explicit mock mode and Axios.
5. Adapters normalize identifiers, dates, nested references, and pagination metadata.
6. The API client applies the configured base URL, cookie transport, timeout, and error normalization.

## State ownership

- TanStack Query: future server state, caching, pagination, invalidation, and mutations.
- Zustand: current-user UI state, theme, sidebar, bookmarks, development registrations, notifications, messages, and selected booth.
- Local React state: filters, dialogs, active conversation, form steps, and floor-plan interaction.
- React Hook Form and Zod: critical form values and client validation.

Authoritative access control, validation, concurrency decisions, and ownership checks remain backend responsibilities.

## Floor-plan design

`FloorPlan` renders one normalized booth model in three modes:

- Organizer: select, drag, edit, save, and publish affordances.
- Exhibitor: view eligibility and request reservation for available booths.
- Attendee: read-only booth and exhibitor discovery.

The component provides a table alternative, text status labels, keyboard-addressable booth buttons, zoom controls, and a floor-plan adapter boundary.

## Theming

CSS variables define light and dark surfaces, typography, borders, semantic status colors, focus treatment, and motion behavior. The preference is persisted through Zustand, supports a system option, and honors reduced-motion preferences.

## Performance

Public and dashboard page modules are lazy-loaded by route. Images use local paths and event card images use lazy loading. Large server collections are expected to use backend pagination rather than unbounded client lists.
