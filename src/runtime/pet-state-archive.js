export const petCoreKey = key => key + '__state2';
const storiesKey = key => key + '__stories2';
const dayKey = (key, date) => key + '__day2_' + encodeURIComponent(date);
const isMap = value => !!value && typeof value === 'object' && !Array.isArray(value);
const equal = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

export function petArchiveState(archive, key) {
  const entry = archive.get(petCoreKey(key));
  if (!entry) return entry;
  const state = { ...entry.state };
  for (const field of ['days', 'logs']) {
    if (!entry[field]) continue;
    const kind = field === 'days' ? 'day' : 'log';
    state[field] = Object.fromEntries(entry[field].map(date => {
      const day = archive.get(dayKey(key, date));
      if (!day || !Object.hasOwn(day, kind)) throw new Error('宠物记录缺少日期数据');
      return [date, day[kind]];
    }));
  }
  if (entry.hasStories) {
    const stories = archive.get(storiesKey(key));
    if (!Array.isArray(stories)) throw new Error('宠物档案缺少剧情记录');
    state.storyRecords = stories;
  }
  return { savedAt:entry.savedAt, state };
}

export function petArchiveChanges(archive, key, value) {
  const changes = new Map();
  const core = petCoreKey(key);
  const previous = archive.get(core);
  const oldDates = new Set([...(previous?.days || []), ...(previous?.logs || [])]);
  if (value === null) {
    changes.set(core, null);
    if (previous?.hasStories) changes.set(storiesKey(key), null);
    for (const date of oldDates) changes.set(dayKey(key, date), null);
    return changes;
  }

  const state = { ...value.state };
  const entry = { savedAt:value.savedAt, state };
  if (isMap(state.days)) { entry.days = Object.keys(state.days); delete state.days; }
  if (isMap(state.logs)) { entry.logs = Object.keys(state.logs); delete state.logs; }
  const dates = new Set([...(entry.days || []), ...(entry.logs || [])]);
  for (const date of dates) {
    const part = {};
    if (entry.days && Object.hasOwn(value.state.days, date)) part.day = value.state.days[date];
    if (entry.logs && Object.hasOwn(value.state.logs, date)) part.log = value.state.logs[date];
    const partKey = dayKey(key, date);
    const existing = archive.get(partKey);
    if (!existing || !equal(existing.day, part.day) || !equal(existing.log, part.log)) changes.set(partKey, part);
  }
  for (const date of oldDates) if (!dates.has(date)) changes.set(dayKey(key, date), null);
  if (Array.isArray(state.storyRecords)) {
    entry.hasStories = true;
    if (!equal(archive.get(storiesKey(key)), state.storyRecords)) changes.set(storiesKey(key), state.storyRecords);
    delete state.storyRecords;
  } else if (previous?.hasStories) changes.set(storiesKey(key), null);
  changes.set(core, entry);
  return changes;
}
