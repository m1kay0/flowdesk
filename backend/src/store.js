import {randomBytes, scryptSync, timingSafeEqual, createHash} from 'node:crypto';

const digest = value => createHash('sha256').update(value).digest('hex');
export const makePasswordHash = password => {
  const salt = randomBytes(16).toString('hex');
  const key = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${key}`;
};
export const checkPassword = (password, saved) => {
  if (typeof saved !== 'string' || !saved.includes(':')) return false;
  const [salt, hex] = saved.split(':');
  const expected = Buffer.from(hex, 'hex');
  if (expected.length !== 64) return false;
  return timingSafeEqual(scryptSync(password, salt, 64), expected);
};

export class InMemoryStore {
  constructor({now = () => Date.now()} = {}) {
    this.now = now;
    this.users = new Map();
    this.sessions = new Map();
    this.resetTokens = new Map();
    this.comments = new Map();
  }
  register({email, password}) {
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw Object.assign(new Error('Valid email is required'), {status: 400});
    if (typeof password !== 'string' || password.length < 12 || password.length > 256) throw Object.assign(new Error('Password must be 12-256 characters'), {status: 400});
    const normalized = email.trim().toLowerCase();
    if (this.users.has(normalized)) throw Object.assign(new Error('User already exists'), {status: 409});
    const user = {id: randomBytes(12).toString('hex'), email: normalized, passwordHash: makePasswordHash(password)};
    this.users.set(normalized, user);
    return {id: user.id, email: user.email};
  }
  login({email, password}) {
    const u = typeof email === 'string' ? this.users.get(email.trim().toLowerCase()) : null;
    if (!u || typeof password !== 'string' || !checkPassword(password, u.passwordHash)) throw Object.assign(new Error('Invalid credentials'), {status: 401});
    const token = randomBytes(32).toString('hex');
    this.sessions.set(digest(token), {userId:u.id, expiresAt:this.now() + 60 * 60 * 1000});
    return {token, tokenType:'Bearer', expiresIn:3600};
  }
  authenticate(header) {
    const match = /^Bearer ([a-f0-9]{64})$/.exec(header || '');
    const session = match ? this.sessions.get(digest(match[1])) : null;
    if (!session || session.expiresAt <= this.now()) throw Object.assign(new Error('Unauthorized'), {status: 401});
    return session.userId;
  }
  requestReset({email}) {
    const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const user = this.users.get(normalized);
    if (!user) return {message:'If the account exists, reset instructions will be sent.'};
    for (const [hash, entry] of this.resetTokens) if (entry.userId === user.id) this.resetTokens.delete(hash);
    const token = randomBytes(32).toString('hex');
    this.resetTokens.set(digest(token), {userId:user.id, expiresAt:this.now() + 15 * 60 * 1000});
    return {message:'If the account exists, reset instructions will be sent.', developmentToken:token};
  }
  resetPassword({token, newPassword}) {
    if (typeof newPassword !== 'string' || newPassword.length < 12 || newPassword.length > 256) throw Object.assign(new Error('Password must be 12-256 characters'), {status:400});
    if (typeof token !== 'string') throw Object.assign(new Error('Invalid or expired reset token'), {status:400});
    const hash = digest(token), entry = this.resetTokens.get(hash);
    if (!entry || entry.expiresAt <= this.now()) throw Object.assign(new Error('Invalid or expired reset token'), {status:400});
    this.resetTokens.delete(hash);
    const user = [...this.users.values()].find(x => x.id === entry.userId);
    if (!user) throw Object.assign(new Error('Invalid or expired reset token'), {status:400});
    user.passwordHash = makePasswordHash(newPassword);
    for (const [key, session] of this.sessions) if(session.userId === user.id) this.sessions.delete(key);
    return {message:'Password updated'};
  }
  addComment({taskId, authorId, body}) {
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(taskId)) throw Object.assign(new Error('Invalid task ID'), {status:400});
    if (typeof body !== 'string' || !body.trim() || body.length > 5000) throw Object.assign(new Error('Comment must have 1-5000 characters'), {status:400});
    const comment = {id:randomBytes(12).toString('hex'), taskId, authorId, body:body.trim(), createdAt:new Date(this.now()).toISOString()};
    this.comments.set(taskId, [...(this.comments.get(taskId) || []), comment]);
    return comment;
  }
  listComments(taskId) { return this.comments.get(taskId) || []; }
}
