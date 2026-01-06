# module/gcalendar - V8 module

Connect Google Calendar actions to your workflows with a focused helper that covers common tasks like listing calendars, searching events, and checking availability. It is designed to keep automation setup lightweight and predictable.

Learn more at https://instago.ai.

## Technical reference

Exports:
- `configure({ calendarId?, userId? })`
- `calendarsList({ maxResults?, minAccessRole?, showHidden?, showDeleted?, scope? })`
- `aclList({ calendarId?, scope? })`
- `colors({ scope? })`
- `time({ timezone?, scope? })`
- `events({ calendarId?, from?, to?, maxResults?, singleEvents?, orderBy?, scope? })`
- `eventsAll({ from?, to?, maxResults?, scope? })`
- `eventGet({ calendarId?, eventId, scope? })`
- `search({ calendarId?, query, from?, to?, maxResults?, scope? })`
- `create({ calendarId?, summary, from, to, attendees?, location?, description?, timezone?, scope? })`
- `update({ calendarId?, eventId, summary?, from?, to?, attendees?, location?, description?, timezone?, scope? })`
- `remove({ calendarId?, eventId, scope? })`
- `respond({ calendarId?, eventId, status, sendUpdates?, scope? })`
- `freebusy({ calendars, from, to, timezone?, scope? })`
- `conflicts({ calendars, from, to, timezone?, scope? })`

Configuration:
- `configure({ calendarId?, userId? })` sets defaults (`calendarId` defaults to `primary`, `userId` defaults to `me`).
- `env.json` has no required or optional keys.
- Ensure `gauth@latest` is configured before calling calendar methods; scopes are passed through via `scope` arguments.

Usage:
```js
const gcalendar = require('gcalendar@latest');

gcalendar.configure({ calendarId: 'primary', userId: 'me' });
```

Examples:
```js
const gcalendar = require('gcalendar@latest');

await gcalendar.calendarsList();
await gcalendar.colors();
await gcalendar.time({ timezone: 'America/New_York' });
```

```js
await gcalendar.events({
  calendarId: 'primary',
  from: '2025-01-01T00:00:00Z',
  to: '2025-01-08T00:00:00Z',
  maxResults: 50
});

await gcalendar.search({
  calendarId: 'primary',
  query: 'meeting',
  from: '2025-01-01T00:00:00Z',
  to: '2025-01-31T00:00:00Z',
  maxResults: 50
});
```

```js
await gcalendar.create({
  calendarId: 'primary',
  summary: 'Team Sync',
  from: '2025-01-15T14:00:00Z',
  to: '2025-01-15T15:00:00Z',
  attendees: 'alice@example.com,bob@example.com',
  location: 'Zoom'
});

await gcalendar.respond({ calendarId: 'primary', eventId, status: 'accepted' });
await gcalendar.freebusy({
  calendars: 'primary,work@example.com',
  from: '2025-01-15T00:00:00Z',
  to: '2025-01-16T00:00:00Z'
});
```
