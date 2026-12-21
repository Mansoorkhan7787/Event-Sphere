# Route Map

All backend-dependent routes use development data until their services are connected.

## Public

`/`, `/about`, `/events`, `/events/:eventId`, `/exhibitors`, `/exhibitors/:exhibitorId`, `/contact`, `/faq`, `/privacy-policy`, `/terms`

## Authentication

`/login`, `/register`, `/forgot-password`, `/reset-password`

## Organizer

`/admin/dashboard`, `/admin/events`, `/admin/events/create`, `/admin/events/:eventId`, `/admin/events/:eventId/edit`, `/admin/applications`, `/admin/applications/:applicationId`, `/admin/exhibitors`, `/admin/events/:eventId/booths`, `/admin/events/:eventId/floor-plan`, `/admin/events/:eventId/schedule`, `/admin/attendees`, `/admin/analytics`, `/admin/messages`, `/admin/notifications`, `/admin/support`, `/admin/settings`

## Exhibitor

`/exhibitor/dashboard`, `/exhibitor/events`, `/exhibitor/events/:eventId/apply`, `/exhibitor/applications`, `/exhibitor/applications/:applicationId`, `/exhibitor/events/:eventId/booths`, `/exhibitor/booths`, `/exhibitor/products`, `/exhibitor/staff`, `/exhibitor/company-profile`, `/exhibitor/messages`, `/exhibitor/notifications`, `/exhibitor/support`, `/exhibitor/settings`

## Attendee

`/attendee/dashboard`, `/attendee/events`, `/attendee/events/:eventId/register`, `/attendee/registrations`, `/attendee/exhibitors`, `/attendee/events/:eventId/floor-plan`, `/attendee/events/:eventId/schedule`, `/attendee/sessions/:sessionId`, `/attendee/bookmarks`, `/attendee/messages`, `/attendee/notifications`, `/attendee/support`, `/attendee/settings`

## Errors

`/unauthorized`, `/server-error`, and the wildcard not-found route.
