import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// GET all users (admin only)
router.get('/', requireRole('admin'), (req: Request, res: Response) => {
  const db = getDb();
  const users = db.prepare(
    'SELECT id, name, email, role, created_at FROM users ORDER BY name'
  ).all();
  return res.json(users);
});

// GET all presenters (for tagging - admin & presenter)
router.get('/presenters', requireRole('admin', 'presenter'), (req: Request, res: Response) => {
  const db = getDb();
  const presenters = db.prepare(
    "SELECT id, name, email FROM users WHERE role IN ('admin', 'presenter') ORDER BY name"
  ).all();
  return res.json(presenters);
});

// POST create user (admin only)
router.post('/', requireRole('admin'), (req: Request, res: Response) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'name, email, password, and role required' });
  }
  if (!['admin', 'presenter', 'viewer'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'Email already in use' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const id = uuidv4();
  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
  ).run(id, name, email, hash, role);

  return res.status(201).json({ id, name, email, role });
});

// PATCH update user role (admin only)
router.patch('/:id/role', requireRole('admin'), (req: Request, res: Response) => {
  const { role } = req.body;
  if (!['admin', 'presenter', 'viewer'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  const db = getDb();
  const result = db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json({ success: true });
});

// DELETE user (admin only)
router.delete('/:id', requireRole('admin'), (req: Request, res: Response) => {
  if (req.user!.id === req.params.id) {
    return res.status(400).json({ error: 'Cannot delete yourself' });
  }
  const db = getDb();
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json({ success: true });
});

export default router;
