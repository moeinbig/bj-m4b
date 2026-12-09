import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import express from 'express';
import {createMailFormRouter, validateRequest} from '../mail-form.js';

const valid = {type:'growth', name:'آزمون', phone:'۰۹۱۲۳۴۵۶۷۸۹', email:'', biz:'', mode:'آنلاین', note:'آزمایش', topic:'', src:'ig'};
let server, base, send, calls, now;
before(async () => {
  calls = []; now = 0;
  send = async (message) => { calls.push(message); return {accepted:['bj@kimgroup.ir']}; };
  const app = express();
  app.use(createMailFormRouter({sendMail:(message) => send(message), now:() => now}));
  app.use((req,res) => res.status(405).set('Allow','GET, HEAD').end());
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));
const post = (body, headers = {}) => fetch(`${base}/api/request`, {method:'POST', headers:{'Content-Type':'application/json', ...headers}, body:typeof body === 'string' ? body : JSON.stringify(body)});

test('reject missing contact, invalid emails, phone and header injection', () => {
  for (const input of [
    {...valid,phone:''}, {...valid,type:'__proto__'}, {...valid,phone:'12'},
    {...valid,phone:'',email:'a@example.com\r\nBcc:other@example.org'},
    {...valid,phone:'',email:'invalid'}, {...valid,name:'a'.repeat(101)}, {...valid,note:'x'.repeat(2001)},
  ]) assert.equal(validateRequest(input), null);
  assert.ok(validateRequest(valid));
  assert.ok(validateRequest({...valid,phone:'',email:'visitor@example.com'}));
});

test('valid submissions go only to fixed mailbox and email reply-to is sanitized', async () => {
  let res = await post({...valid,phone:'',email:'visitor@example.com'});
  assert.equal(res.status,200); assert.deepEqual(await res.json(), {ok:true});
  assert.equal(calls.length,1);
  assert.equal(calls[0].from,'bj@kimgroup.ir'); assert.equal(calls[0].to,'bj@kimgroup.ir');
  assert.equal(calls[0].replyTo,'visitor@example.com');
  assert.ok(calls[0].text.includes('ایمیل: visitor@example.com'));
  res = await post(valid); assert.equal(res.status,200); await res.text();
  assert.ok(!('replyTo' in calls[1]));
});

test('reject cross-origin, non-JSON, oversized and malformed requests', async () => {
  now += 600001;
  assert.equal((await post(valid, {Origin:'https://evil.example'})).status,403);
  assert.equal((await post(valid, {'Sec-Fetch-Site':'cross-site'})).status,403);
  assert.equal((await post('hello', {'Content-Type':'text/plain'})).status,415);
  assert.equal((await post('{')).status,400);
  assert.equal((await post(JSON.stringify({x:'x'.repeat(9000)}))).status,413);
  assert.equal((await post({...valid,phone:'',email:''})).status,400);
  assert.equal(calls.length,2);
});

test('limits attempts per client and expires the limit', async () => {
  now += 600001;
  for (let i=0; i<5; i++) assert.equal((await post(valid)).status,200);
  assert.equal((await post(valid)).status,429);
  now += 600001;
  assert.equal((await post(valid)).status,200);
});

test('unaccepted recipient or SMTP failure returns error without disclosure', async () => {
  now += 600001;
  send = async () => ({accepted:[]});
  let res = await post(valid);
  assert.equal(res.status,503); assert.deepEqual(await res.json(),{error:'delivery_unavailable'});
  send = async () => {throw new Error('test private password');};
  res = await post(valid);
  assert.equal(res.status,503); assert.ok(!(await res.text()).includes('private password'));
});
