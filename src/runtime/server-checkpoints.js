const INDEX = 'wanban-xiaowu-checkpoints-v2.json';
const PREFIX = 'wanban-xiaowu-save-v2-';
const FILE_PATTERN = /^wanban-xiaowu-save-v2-[0-9]+-[a-z0-9-]+\.json$/;

function encode(value) {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  let binary = '';
  for (let i = 0; i < bytes.length; i += 16384) binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(binary);
}

function mergeEntries(entries) {
  return [...new Map(entries.map(entry => [entry.name, entry])).values()].sort((a, b) => b.savedAt - a.savedAt);
}

export function createServerCheckpoints({ headers, request = fetch }) {
  async function call(path, options = {}) {
    const response = await request(path, { cache:'no-store', credentials:'same-origin', signal:AbortSignal.timeout(30000), ...options });
    if (!response.ok && response.status !== 404) {
      throw new Error(response.status === 401 || response.status === 403 ? '请重新登录当前酒馆账号' : '酒馆服务器返回 HTTP ' + response.status);
    }
    return response;
  }

  async function account() {
    const response = await call('/api/users/me');
    if (!response.ok) throw new Error('当前酒馆无法核对备份账号');
    const user = await response.json();
    if (typeof user.handle !== 'string' || !user.handle) throw new Error('当前酒馆无法核对备份账号');
    return user.handle;
  }

  async function getFile(name) {
    if (name !== INDEX && !FILE_PATTERN.test(name)) throw new Error('备份文件名无效');
    const response = await call('/user/files/' + name);
    return response.ok ? await response.text() : null;
  }

  async function list(expectedAccount) {
    const text = await getFile(INDEX);
    if (text == null) return [];
    const index = JSON.parse(text);
    if (index.format !== 'wanban-xiaowu-checkpoints' || index.account !== expectedAccount || !Array.isArray(index.entries)
      || index.entries.some(entry => !FILE_PATTERN.test(entry?.name || '') || !Number.isFinite(entry.savedAt))) {
      throw new Error('服务器备份目录无法校验，已保留旧备份');
    }
    return mergeEntries(index.entries);
  }

  async function uploadVerified(name, text, expectedAccount) {
    if (await account() !== expectedAccount) throw new Error('酒馆账号已切换');
    const response = await call('/api/files/upload', { method:'POST', headers:headers(), body:JSON.stringify({ name, data:encode(text) }) });
    if (!response.ok) throw new Error('当前酒馆版本没有可用的文件上传接口');
    const file = await response.json();
    if (String(file.path || '').replace(/^\//, '') !== 'user/files/' + name) throw new Error('酒馆返回了异常的备份路径');
    if (await account() !== expectedAccount || await getFile(name) !== text) throw new Error('服务器备份读回校验失败');
  }

  async function save(data, expectedAccount) {
    const prior = await list(expectedAccount);
    const savedAt = Date.now();
    const name = PREFIX + savedAt + '-' + (globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)) + '.json';
    const entry = { name, savedAt };
    const packet = { format:'wanban-xiaowu-server-save', account:expectedAccount, data };
    if (typeof CompressionStream === 'function' && typeof DecompressionStream === 'function') {
      const raw = new Blob([JSON.stringify(data)]).stream();
      const compressed = await new Response(raw.pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
      const packed = encode(new Uint8Array(compressed));
      if (packed.length < JSON.stringify(data).length) {
        delete packet.data;
        packet.gzip = packed;
      }
    }
    await uploadVerified(name, JSON.stringify(packet), expectedAccount);
    // Each save has its own filename, so updating the directory cannot overwrite a previous backup.
    const entries = mergeEntries([entry, ...prior, ...await list(expectedAccount)]);
    await uploadVerified(INDEX, JSON.stringify({ format:'wanban-xiaowu-checkpoints', account:expectedAccount, entries }), expectedAccount);
    return entry;
  }

  async function load(name, expectedAccount) {
    const text = await getFile(name);
    if (!text) throw new Error('找不到这份服务器备份');
    const packet = JSON.parse(text);
    if (packet.format !== 'wanban-xiaowu-server-save' || packet.account !== expectedAccount) throw new Error('服务器备份的账号或格式不匹配');
    let data = packet.data;
    if (packet.gzip && !data) {
      const bytes = Uint8Array.from(atob(packet.gzip), char => char.charCodeAt(0));
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      data = JSON.parse(await new Response(stream).text());
    }
    if (data?.scriptId !== 'wanbanXiaowu') throw new Error('服务器备份格式不匹配');
    if (await account() !== expectedAccount) throw new Error('酒馆账号已切换');
    return data;
  }

  return { account, list, save, load };
}
