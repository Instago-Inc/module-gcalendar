## v1.0.3 - Docs polish and dependency refresh
Clarifies the gcalendar helper narrative, highlights the typical response shape, and flags the latest dependency stack so automation teams understand exactly what to expect.

### Added
- Documented that gcalendar methods return `{ ok, status?, data?, raw? }` or `{ ok: false, error }` for failed validations to set clearer expectations for consumers.

### Changed
- Refreshes the README and HTML docs copy to lean into everyday scheduling workflows, and adds a changelog section so changes stay visible inside the docs bundle.
- Notes in the helper comments that the runtime now leans on `@latest` releases for `http`, `json`, `auth`, `gauth`, `qs`, and `log`.

## v1.0.2 - Docs Refresh for Google Calendar Helper
Refined the messaging around Google Calendar workflow automation to spotlight listing calendars, searching events, and checking availability while keeping configuration details transparent.

### Changed
- Updated README and docs copy to highlight the helper's core calendar actions and clarify that `env.json` has no keys.
