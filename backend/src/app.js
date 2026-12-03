import {createServer} from 'node:http';
import {InMemoryStore} from './store.js';

const MAX_BODY_BYTES = 16_384;
const json = (res, status, data) => {
  const payload = JSON.stringify(data);
  res.writeHead(status, {'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});
  res.end(payload);
};
const readJson = async req => {
  let body = '', bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > MAX_BODY_BYTES) throw Object.assign(new Error('Request too large'), {status:413});
    body += chunk.toString('utf8');
  }
  let input;
  try { input = JSON.parse(body); } catch { throw Object.assign(new Error('Invalid JSON'), {status:400}); }
  if (input === null || typeof input !== 'object' || Array.isArray(input)) throw Object.assign(new Error('JSON object required'), {status:400});
  return input;
};
export function createApp({store = new InMemoryStore(), development = false} = {}) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const method = req.method;
      if (method === 'GET' && url.pathname === '/health') return json(res,200,{status:'ok',storage:'volatile-demo'});
      if (method === 'POST' && url.pathname === '/api/auth/register') return json(res,201,store.register(await readJson(req)));
      if (method === 'POST' && url.pathname === '/api/auth/login') return json(res,200,store.login(await readJson(req)));
      if (method === 'POST' && url.pathname === '/api/auth/forgot-password') {
        const result = store.requestReset(await readJson(req));
        if (!development) delete result.developmentToken;
        return json(res,200,result);
      }
      if (method === 'POST' && url.pathname === '/api/auth/reset-password') return json(res,200,store.resetPassword(await readJson(req)));
      const comments = /^\/api\/tasks\/([a-zA-Z0-9_-]{1,64})\/comments$/.exec(url.pathname);
      if (comments && method === 'POST') {
        const authorId = store.authenticate(req.headers.authorization);
        return json(res,201,store.addComment({taskId:comments[1],authorId, ...await readJson(req)}));
      }
      if (comments && method === 'GET') {
        store.authenticate(req.headers.authorization);
        return json(res,200,{items:store.listComments(comments[1])});
      }
      return json(res,404,{error:'Not found'});
    } catch (error) {
      return json(res,Number.isInteger(error.status) ? error.status : 500,{error:error.status ? error.message : 'Internal server error'});
    }
  });
}
