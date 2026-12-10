const PREFIX = 'wanbanXiaowu_gameRecord_v2__';
export const GAME_RECORD_CONTEXT_PREFIX = 'wanbanXiaowu_gameContext_v2__';

const rowKey = (game, id) => PREFIX + encodeURIComponent(game) + '/' + encodeURIComponent(id);

export function isGameRecordRow(key) { return typeof key === 'string' && key.startsWith(PREFIX); }

export function normalizeGameRecords(game, records) {
  const used = new Set();
  return records.filter(row => row && typeof row === 'object' && !Array.isArray(row)).map((row, index) => {
    let id = typeof row.id === 'string' && row.id ? row.id : 'rec_legacy_' + game + '_' + (row.savedAt || 0) + '_' + index;
    while (used.has(id)) id += '_legacy_' + index;
    used.add(id);
    return id === row.id && row.log != null ? row : { ...row, id, log:row.log ?? '' };
  });
}

function fingerprint(serialized) {
  let hash = 2166136261;
  for (let i = 0; i < serialized.length; i += 1) hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36) + '_' + serialized.length;
}

export function buildRecordBackup(games) {
  const lookup = new Map();
  const roles = new Map();
  const gamesWithoutCopies = Object.fromEntries(Object.entries(games).map(([game, records]) => [game, records.map(record => {
    if (!record.roleContext || typeof record.roleContext !== 'object') return record;
    const { roleContext, ...data } = record;
    const key = contextKey(roleContext, lookup, roles);
    return { ...data, roleContextRef:key };
  })]));
  return { records:gamesWithoutCopies, roles:Object.fromEntries(roles) };
}

function contextKey(context, lookup, changes) {
  const serialized = JSON.stringify(context);
  const stem = GAME_RECORD_CONTEXT_PREFIX + fingerprint(serialized);
  let key = stem;
  for (let attempt = 1; ; attempt += 1) {
    const existing = changes.get(key) ?? lookup.get(key);
    if (existing === undefined) { changes.set(key, context); return key; }
    if (existing === context || JSON.stringify(existing) === serialized) return key;
    key = stem + '_' + attempt;
  }
}

function archiveRow(game, record, order, lookup, changes) {
  const { roleContext, ...data } = record;
  const roleKey = roleContext && typeof roleContext === 'object' ? contextKey(roleContext, lookup, changes) : '';
  return { game, order, data:roleKey ? data : record, roleKey };
}

export function readGameRecordRows(archive, recoverRole = () => null) {
  const groups = new Map();
  for (const [key, row] of archive) {
    if (!isGameRecordRow(key) || !row?.data || typeof row.game !== 'string') continue;
    let rows = groups.get(row.game);
    if (!rows) groups.set(row.game, rows = []);
    rows.push(row);
  }
  return Object.fromEntries(Array.from(groups, ([game, rows]) => [
    game,
    rows.sort((a, b) => b.order - a.order || String(b.data.id).localeCompare(String(a.data.id))).map(row => {
      if (!row.roleKey) return row.data;
      const role = archive.get(row.roleKey) || recoverRole(row);
      return role ? { ...row.data, roleContext:role } : row.data;
    }),
  ]));
}

export function addGameRecordChanges(archive, changes, game, previous, current, { replaceOrder = false } = {}) {
  const incoming = new Set(current.map(record => record.id));
  const prior = new Map(previous.map(record => [record.id, record]));
  // Sequences preserve the prior display order during import and migration.
  const maxOrder = previous.reduce((max, record) => Math.max(max, archive.get(rowKey(game, record.id))?.order || 0), 0);
  let nextOrder = Math.max(Date.now(), maxOrder + current.length + 1);
  for (const record of current) {
    const key = rowKey(game, record.id);
    const earlier = prior.get(record.id);
    const stored = archive.get(key);
    if (!replaceOrder && record === earlier && stored) continue;
    const keepOrder = !replaceOrder && stored && record.savedAt === earlier?.savedAt;
    changes.set(key, archiveRow(game, record, keepOrder ? stored.order : nextOrder--, archive, changes));
  }
  for (const record of previous) {
    if (!incoming.has(record.id)) changes.set(rowKey(game, record.id), null);
  }
}

export function expandRecordBackup(records, contexts) {
  return Object.fromEntries(Object.entries(records).map(([game, gameRecords]) => [game,
    Array.isArray(gameRecords) ? gameRecords.map(record => {
      if (!record || typeof record !== 'object' || !Object.hasOwn(record, 'roleContextRef')) return record;
      const { roleContextRef, ...rest } = record;
      if (!Object.hasOwn(contexts, roleContextRef) || !contexts[roleContextRef]) throw new Error('备份缺少游戏记录关联的角色快照。');
      return { ...rest, roleContext:contexts[roleContextRef] };
    }) : gameRecords,
  ]));
}
