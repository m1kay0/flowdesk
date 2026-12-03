import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../src/app.js';

async function harness(fn) {
  const app = createApp({development:true});
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  const root = `http://127.0.0.1:${app.address().port}`;
  const request = async (path, method = 'GET', body, token) => {
    const response = await fetch(root + path,{method,headers:{...(body ? {'content-type':'application/json'}:{}),...(token?{authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined});
    return {status:response.status, data:await response.json()};
  };
  try { await fn(request); } finally { await new Promise(resolve=>app.close(resolve)); }
}

test('register, authenticate and post/list comments',async()=>harness(async request=>{
  const email='person@example.com', password='an-example-password-123';
  assert.equal((await request('/api/auth/register','POST',{email,password})).status,201);
  assert.equal((await request('/api/auth/register','POST',{email,password})).status,409);
  assert.equal((await request('/api/tasks/demo/comments')).status,401);
  const login=await request('/api/auth/login','POST',{email,password});
  assert.equal(login.status,200);
  const c=await request('/api/tasks/demo/comments','POST',{body:'First note'},login.data.token);
  assert.equal(c.status,201);
  const list=await request('/api/tasks/demo/comments','GET',undefined,login.data.token);
  assert.equal(list.status,200);
  assert.equal(list.data.items[0].body,'First note');
  const spoof=await request('/api/tasks/demo/comments','POST',{body:'Second note',authorId:'other-user',taskId:'other-task'},login.data.token);
  assert.equal(spoof.data.authorId,c.data.authorId);
  assert.equal(spoof.data.taskId,'demo');
}));

test('reset is single use and revokes existing sessions',async()=>harness(async request=>{
  const email='person@example.com', password='an-example-password-123';
  await request('/api/auth/register','POST',{email,password});
  const login=await request('/api/auth/login','POST',{email,password});
  const reset=await request('/api/auth/forgot-password','POST',{email});
  assert.ok(reset.data.developmentToken);
  assert.equal((await request('/api/auth/reset-password','POST',{token:reset.data.developmentToken,newPassword:'new-secret-password-123'})).status,200);
  assert.equal((await request('/api/auth/reset-password','POST',{token:reset.data.developmentToken,newPassword:'second-new-password'})).status,400);
  assert.equal((await request('/api/tasks/demo/comments','GET',undefined,login.data.token)).status,401);
  assert.equal((await request('/api/auth/login','POST',{email,password})).status,401);
}));

test('forgot password gives same response for unknown accounts',async()=>harness(async request=>{
  const result=await request('/api/auth/forgot-password','POST',{email:'unknown@example.com'});
  assert.equal(result.status,200);
  assert.equal(result.data.developmentToken,undefined);
}));
