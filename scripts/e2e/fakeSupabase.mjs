// A small in-memory stand-in for Supabase: enough of Auth and PostgREST for the admin
// to sign in, read and write. Nothing in these tests can reach the real database.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const base64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

export async function startFakeSupabase({ email, password, tables }) {
  const user = { id: randomUUID(), aud: 'authenticated', role: 'authenticated', email, app_metadata: {}, user_metadata: {} };
  const db = { profiles: [{ id: user.id, role: 'admin' }], ...structuredClone(tables) };
  const writes = [];

  const session = () => {
    const expiresAt = Math.floor(Date.now() / 1000) + 3600;
    return {
      access_token: `${base64({ alg: 'none' })}.${base64({ sub: user.id, exp: expiresAt, role: 'authenticated' })}.test`,
      refresh_token: 'test-refresh',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: expiresAt,
      user,
    };
  };

  const OPERATORS = {
    eq: (cell, value) => String(cell) === value,
    neq: (cell, value) => String(cell) !== value,
    in: (cell, value) => value.slice(1, -1).split(',').map((v) => v.replace(/^"|"$/g, '')).includes(String(cell)),
    is: (cell, value) => String(cell ?? null) === value,
  };
  const matches = (row, params) =>
    [...params].every(([column, filter]) => {
      const [, operator, value] = /^(\w+)\.(.*)$/s.exec(filter) || [];
      return !OPERATORS[operator] || ['select', 'order', 'limit', 'offset', 'columns', 'or'].includes(column)
        ? true
        : OPERATORS[operator](row[column], value);
    });

  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : null;
    const url = new URL(req.url, 'http://localhost');
    const reply = (status, value) => {
      res.writeHead(status, {
        'content-type': 'application/json',
        'access-control-allow-origin': '*',
        'access-control-allow-headers': req.headers['access-control-request-headers'] || '*',
        'access-control-allow-methods': 'GET,HEAD,POST,PATCH,DELETE,OPTIONS',
      });
      res.end(value === undefined ? '' : JSON.stringify(value));
    };

    if (req.method === 'OPTIONS') return reply(200, {});
    if (url.pathname === '/auth/v1/token') {
      if (body?.refresh_token || (body?.email === email && body?.password === password)) return reply(200, session());
      return reply(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    }
    if (url.pathname === '/auth/v1/user') return reply(200, user);
    if (url.pathname === '/auth/v1/logout') return reply(204);
    if (!url.pathname.startsWith('/rest/v1/') || url.pathname.startsWith('/rest/v1/rpc/')) return reply(200, []);

    const table = url.pathname.split('/')[3];
    const rows = (db[table] ||= []);
    let result = rows.filter((row) => matches(row, url.searchParams));

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      if (!req.headers.authorization?.endsWith('.test')) return reply(401, { message: 'Not signed in' });
      writes.push({ method: req.method, table, body });
      const now = new Date().toISOString();
      if (req.method === 'POST') {
        result = [body].flat().map((row) => ({ id: randomUUID(), created_at: now, updated_at: now, ...row }));
        rows.push(...result);
      } else if (req.method === 'PATCH') {
        result.forEach((row) => Object.assign(row, body, { updated_at: now }));
      } else if (req.method === 'DELETE') {
        db[table] = rows.filter((row) => !result.includes(row));
      }
    }

    if (req.headers.accept?.includes('vnd.pgrst.object')) {
      return result.length === 1 ? reply(200, result[0]) : reply(406, { code: 'PGRST116', message: 'Not exactly one row' });
    }
    return reply(200, result);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    db,
    writes,
    close: () => { server.closeAllConnections(); return new Promise((resolve) => server.close(resolve)); },
  };
}
