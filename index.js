// Google Calendar helper using gauth@latest and Calendar REST API.
//
// API (selected):
// - configure({ calendarId?, userId? })
// - calendarsList({ maxResults?, minAccessRole?, showHidden?, showDeleted?, scope? })
// - aclList({ calendarId?, scope? })
// - colors({ scope? })
// - time({ timezone?, scope? })
// - events({ calendarId?, from?, to?, maxResults?, singleEvents?, orderBy?, scope? })
// - eventsAll({ from?, to?, maxResults?, scope? })
// - eventGet({ calendarId?, eventId, scope? })
// - search({ calendarId?, query, from?, to?, maxResults?, scope? })
// - create({ calendarId?, summary, from, to, attendees?, location?, description?, timezone?, scope? })
// - update({ calendarId?, eventId, summary?, from?, to?, attendees?, location?, description?, timezone?, scope? })
// - remove({ calendarId?, eventId, scope? })
// - respond({ calendarId?, eventId, status, sendUpdates?, scope? })
// - freebusy({ calendars, from, to, timezone?, scope? })
// - conflicts({ calendars, from, to, timezone?, scope? })

(function() {
  const httpx = require('http@latest');
  const json = require('json@latest');
  const auth = require('auth@latest');
  const gauth = require('gauth@latest');
  const qs = require('qs@latest');
  const log = require('log@latest').create('gcalendar');

  const CAL_BASE = 'https://www.googleapis.com/calendar/v3';
  const DEFAULT_SCOPE = ['calendar'];
  const state = { calendarId: 'primary', userId: 'me' };

  function configure(opts) {
    if (!opts || typeof opts !== 'object') return;
    if (opts.calendarId) state.calendarId = String(opts.calendarId);
    if (opts.userId) state.userId = String(opts.userId);
  }

  function resolveScope(opts) {
    return (opts && (opts.scope || opts.scopes || opts.services)) || DEFAULT_SCOPE;
  }

  function buildTime(value, timezone) {
    if (!value) return null;
    const s = String(value);
    const out = {};
    if (s.indexOf('T') >= 0 || s.indexOf('Z') >= 0) {
      out.dateTime = s;
    } else {
      out.date = s;
    }
    if (timezone) out.timeZone = String(timezone);
    return out;
  }

  function parseList(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value.map(String).filter(Boolean);
    if (typeof value === 'string') return value.split(/[,\s]+/).map((v) => v.trim()).filter(Boolean);
    return [String(value)];
  }

  function parseAttendees(value) {
    const items = parseList(value);
    return items.map((email) => ({ email }));
  }

  async function request({ path, method, params, bodyObj, scope }) {
    const token = await gauth.auth({ scope: resolveScope({ scope }) });
    let url = CAL_BASE + '/' + String(path || '').replace(/^\//, '');
    if (params && typeof params === 'object') {
      const q = qs.encode(params);
      if (q) url += '?' + q;
    }
    const headers = Object.assign({ 'Content-Type': 'application/json' }, auth.bearer(token));
    const res = await httpx.json({ url, method: method || 'GET', headers, bodyObj });
    const status = res && res.status;
    const ok = res && (typeof res.ok === 'boolean' ? res.ok : !(status >= 400));
    return { ok, status, data: (res && (res.json || res.raw)) || null, raw: res && res.raw };
  }

  async function calendarsList({ maxResults, minAccessRole, showHidden, showDeleted, scope } = {}) {
    const params = {};
    if (maxResults) params.maxResults = Number(maxResults) || 0;
    if (minAccessRole) params.minAccessRole = String(minAccessRole);
    if (showHidden === true) params.showHidden = true;
    if (showDeleted === true) params.showDeleted = true;
    return await request({ path: 'users/' + state.userId + '/calendarList', params, scope });
  }

  async function aclList({ calendarId, scope } = {}) {
    const calId = calendarId || state.calendarId;
    return await request({ path: 'calendars/' + encodeURIComponent(calId) + '/acl', scope });
  }

  async function colors({ scope } = {}) {
    return await request({ path: 'colors', scope });
  }

  async function time({ timezone, scope } = {}) {
    let tz = timezone ? String(timezone) : '';
    if (!tz) {
      const res = await request({ path: 'users/' + state.userId + '/settings/timezone', scope });
      if (res.ok && res.data && res.data.value) tz = String(res.data.value);
    }
    const now = new Date();
    let local = '';
    if (tz) {
      try {
        local = now.toLocaleString('en-US', { timeZone: tz, hour12: false });
      } catch (e) {
        local = '';
      }
    }
    return { ok: true, data: { now: now.toISOString(), timezone: tz, local } };
  }

  async function events({ calendarId, from, to, maxResults, singleEvents, orderBy, scope } = {}) {
    const calId = calendarId || state.calendarId;
    const params = {};
    if (from) params.timeMin = String(from);
    if (to) params.timeMax = String(to);
    if (maxResults) params.maxResults = Number(maxResults) || 0;
    if (singleEvents !== false) params.singleEvents = true;
    if (orderBy) params.orderBy = String(orderBy);
    return await request({ path: 'calendars/' + encodeURIComponent(calId) + '/events', params, scope });
  }

  async function eventsAll({ from, to, maxResults, scope } = {}) {
    const list = await calendarsList({ scope });
    if (!list.ok) return list;
    const items = (list.data && list.data.items) ? list.data.items : [];
    const out = [];
    for (const cal of items) {
      const res = await events({ calendarId: cal.id, from, to, maxResults, scope });
      if (res.ok && res.data && res.data.items) {
        for (const ev of res.data.items) {
          out.push(Object.assign({ calendarId: cal.id }, ev));
        }
      }
    }
    return { ok: true, data: out };
  }

  async function eventGet({ calendarId, eventId, scope } = {}) {
    if (!eventId) return { ok: false, error: 'gcalendar.eventGet: eventId required' };
    const calId = calendarId || state.calendarId;
    return await request({ path: 'calendars/' + encodeURIComponent(calId) + '/events/' + encodeURIComponent(eventId), scope });
  }

  async function search({ calendarId, query, from, to, maxResults, scope } = {}) {
    const calId = calendarId || state.calendarId;
    const params = { q: query || '' };
    if (from) params.timeMin = String(from);
    if (to) params.timeMax = String(to);
    if (maxResults) params.maxResults = Number(maxResults) || 0;
    if (!params.q) return { ok: false, error: 'gcalendar.search: query required' };
    return await request({ path: 'calendars/' + encodeURIComponent(calId) + '/events', params, scope });
  }

  async function create({ calendarId, summary, from, to, attendees, location, description, timezone, scope } = {}) {
    if (!summary) return { ok: false, error: 'gcalendar.create: summary required' };
    if (!from || !to) return { ok: false, error: 'gcalendar.create: from/to required' };
    const calId = calendarId || state.calendarId;
    const body = {
      summary: String(summary),
      start: buildTime(from, timezone),
      end: buildTime(to, timezone)
    };
    if (attendees) body.attendees = parseAttendees(attendees);
    if (location) body.location = String(location);
    if (description) body.description = String(description);
    return await request({ path: 'calendars/' + encodeURIComponent(calId) + '/events', method: 'POST', bodyObj: body, scope });
  }

  async function update({ calendarId, eventId, summary, from, to, attendees, location, description, timezone, scope } = {}) {
    if (!eventId) return { ok: false, error: 'gcalendar.update: eventId required' };
    const calId = calendarId || state.calendarId;
    const body = {};
    if (summary) body.summary = String(summary);
    if (from) body.start = buildTime(from, timezone);
    if (to) body.end = buildTime(to, timezone);
    if (attendees) body.attendees = parseAttendees(attendees);
    if (location) body.location = String(location);
    if (description) body.description = String(description);
    return await request({ path: 'calendars/' + encodeURIComponent(calId) + '/events/' + encodeURIComponent(eventId), method: 'PATCH', bodyObj: body, scope });
  }

  async function remove({ calendarId, eventId, scope } = {}) {
    if (!eventId) return { ok: false, error: 'gcalendar.remove: eventId required' };
    const calId = calendarId || state.calendarId;
    return await request({ path: 'calendars/' + encodeURIComponent(calId) + '/events/' + encodeURIComponent(eventId), method: 'DELETE', scope });
  }

  async function respond({ calendarId, eventId, status, sendUpdates, scope } = {}) {
    if (!eventId) return { ok: false, error: 'gcalendar.respond: eventId required' };
    if (!status) return { ok: false, error: 'gcalendar.respond: status required' };
    const calId = calendarId || state.calendarId;
    const current = await eventGet({ calendarId: calId, eventId, scope });
    if (!current.ok) return current;
    const event = current.data || {};
    const attendees = Array.isArray(event.attendees) ? event.attendees.map((a) => Object.assign({}, a)) : [];
    let updated = false;
    for (const att of attendees) {
      if (att && att.self) {
        att.responseStatus = String(status);
        updated = true;
      }
    }
    if (!updated) attendees.push({ self: true, responseStatus: String(status) });
    const params = {};
    if (sendUpdates) params.sendUpdates = String(sendUpdates);
    return await request({
      path: 'calendars/' + encodeURIComponent(calId) + '/events/' + encodeURIComponent(eventId),
      method: 'PATCH',
      params,
      bodyObj: { attendees },
      scope
    });
  }

  async function freebusy({ calendars, from, to, timezone, scope } = {}) {
    const ids = parseList(calendars);
    if (!from || !to) return { ok: false, error: 'gcalendar.freebusy: from/to required' };
    const body = {
      timeMin: String(from),
      timeMax: String(to),
      items: ids.map((id) => ({ id }))
    };
    if (timezone) body.timeZone = String(timezone);
    return await request({ path: 'freeBusy', method: 'POST', bodyObj: body, scope });
  }

  async function conflicts({ calendars, from, to, timezone, scope } = {}) {
    const res = await freebusy({ calendars, from, to, timezone, scope });
    if (!res.ok) return res;
    const data = res.data || {};
    const out = [];
    const calMap = data.calendars || {};
    Object.keys(calMap).forEach((id) => {
      const busy = calMap[id] && calMap[id].busy ? calMap[id].busy : [];
      for (const slot of busy) {
        out.push({ calendarId: id, start: slot.start, end: slot.end });
      }
    });
    return { ok: true, data: { conflicts: out, hasConflicts: out.length > 0 } };
  }

  module.exports = {
    configure,
    calendarsList,
    aclList,
    colors,
    time,
    events,
    eventsAll,
    eventGet,
    search,
    create,
    update,
    remove,
    respond,
    freebusy,
    conflicts
  };
})();
