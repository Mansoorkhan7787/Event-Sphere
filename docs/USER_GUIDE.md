# EventSphere User Guide

## Start the application

1. Install Node.js 20 or newer and configure MongoDB and the backend environment as described in the developer guide.
2. Start the API with `cd eventsphere-backend` followed by `npm run dev`.
3. For real data, set `VITE_USE_MOCKS=false` and the correct API and socket URLs in the frontend environment. Start the frontend with `cd eventsphere-frontend` and `npm run dev`.
4. Open the Vite URL in a browser. Mock mode displays demonstration data and does not save the demo actions to MongoDB.

## Accounts and access

Register as an attendee or exhibitor, then sign in. An administrator account must be provisioned by the system operator. Use Forgot password to request a reset link; SMTP must be configured for delivery. Do not share passwords or reset links.

## Organizer

- To create an event: sign in as an administrator, open **Expos → Create expo**, enter its title, description, category, venue, city and dates, then choose **Draft** or **Published** and select **Create expo**. Open the saved expo to configure its booths, floor plan and schedule. A draft is visible to organizers; publish it when visitors should be able to find it.
- Create an expo under Expos, enter its dates and venue, then publish it when ready. Open an expo to manage its schedule and floor plan.
- Add sessions with title, description, topic, type, dates, location, capacity and speakers. Edit or delete sessions from the schedule. Inform registered participants before making material changes.
- Open the floor plan to add booths or edit their numbered coordinates and dimensions. Review pending reservations and choose Allocate to approve them.
- Review exhibitor applications, open submitted documents and approve or reject the application. Use the analytics dashboard for registered attendance, digital booth visits and session registrations.
- Review and resolve requests in Support.

## Exhibitor

Complete your company profile before applying. Add company information and optionally upload a logo. Select an expo, fill in products and participation details, attach supporting PDF documents, and submit. Once an organizer approves the application, open that expo's booth layout and reserve an available booth. Manage products and staff from the exhibitor dashboard. Use Messages for eligible organizer or exhibitor conversations.

## Attendee

Browse expos and exhibitor profiles. Register for an expo, then browse its schedule and register for sessions. Bookmark a session to receive an in-app reminder when the maintenance service is running. View booth positions on the floor plan; a registered attendee can check in to a booth. Use Messages for eligible inquiries and Support to report a problem.

## Frequently asked questions

**How do I add demo records?** With the backend configured and connected to MongoDB, run `npm run seed:demo` from `eventsphere-backend`. This adds clearly marked demo expos and sample participation records; existing account passwords and existing record fields are preserved. Demo records affect dashboard totals and should only be used in a database where test data is appropriate. Open `[DEMO] Technology Expo` under the admin's Expos list to explore its configuration. The attendee and exhibitor demo accounts use the credentials provided by the operator; the seed does not change existing passwords.

**Why can I not reserve a booth?** Your exhibitor profile and an approved application for that expo are required, and the booth must still be available.

**Why is a session unavailable?** Its status or capacity may prevent registration. Register for the expo first.

**Why did I not receive a reset email?** Ask the operator to check SMTP configuration and delivery logs. In development without SMTP the API logs the reset URL; treat it as a secret.

**Why is my change not saved?** Confirm that mock mode is disabled, the API and MongoDB are running, and your account has permission. Contact an administrator with the error message; do not send passwords or tokens.

**How do I request help with my data?** Submit a support request. The operator should verify your identity and handle access, correction or deletion requests according to its published privacy process and applicable law.

## Live communication and updates

Open Messages, choose a participant and select Start. Organizers can start conversations with active users; other users can contact an organizer. An attendee can also start an inquiry from a consenting exhibitor profile. Exhibitors with approved participation in the same expo can contact each other through eligible profiles. Incoming messages and notifications update through Socket.IO while the user is connected. Notifications can be marked read from the Notifications page.

Organizers can create or update expo schedules and manage booth reservations. Session and event updates notify relevant registered or bookmarked users. Booth allocation notifies the exhibitor. An expo or session with related records cannot be deleted; cancel it instead to preserve related records.

An exhibitor can assign a product or staff member to an allocated booth from Products or Booth staff. Releasing a booth removes those booth assignments. To make a product visible in the directory, select Publish in exhibitor profile.
