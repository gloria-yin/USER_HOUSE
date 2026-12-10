export function shareGameSnapshots(records) {
  if (!Array.isArray(records)) return records;
  const snapshots = new Map();
  const seen = new WeakSet();
  let changed = false;
  const shared = records.map(record => {
    const role = record?.roleContext;
    if (!role || typeof role !== 'object' || seen.has(role)) return record;
    let serialized;
    try { serialized = JSON.stringify(role); }
    catch (_) { return record; }
    const stored = snapshots.get(serialized);
    if (!stored) {
      snapshots.set(serialized, role);
      seen.add(role);
      return record;
    }
    // IndexedDB's structured clone preserves shared references within a value.
    changed = true;
    return { ...record, roleContext:stored };
  });
  return changed ? shared : records;
}

export function omitRedundantPetState(pet, shard) {
  if (!Object.hasOwn(pet, 'state') || !shard?.state || typeof shard.state !== 'object' || Array.isArray(shard.state)
    || !(Number(shard.savedAt || 0) >= Number(pet.stateSavedAt || 0))) return pet;
  const { state, ...profile } = pet;
  return profile;
}

export function omitDuplicateTrialArchives(state, base, compareContents = false) {
  if (!Array.isArray(state?.archives) || !Array.isArray(base?.archives)) return state;
  const archives = state.archives;
  const saved = base.archives;
  if (archives !== saved && (!compareContents || archives.length !== saved.length || JSON.stringify(archives) !== JSON.stringify(saved))) return state;
  const { archives:duplicate, ...progress } = state;
  return progress;
}
