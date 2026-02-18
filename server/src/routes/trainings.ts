import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticate);

function getTrainingWithPresenters(db: any, trainingId: string) {
  const training = db.prepare('SELECT * FROM trainings WHERE id = ?').get(trainingId);
  if (!training) return null;
  const presenters = db.prepare(`
    SELECT u.id, u.name, u.email FROM users u
    JOIN training_presenters tp ON tp.user_id = u.id
    WHERE tp.training_id = ?
  `).all(trainingId);
  return { ...training, presenters };
}

// GET all trainings (admin sees all, presenter sees own)
router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  let rows: any[];

  if (req.user!.role === 'admin') {
    rows = db.prepare('SELECT * FROM trainings ORDER BY scheduled_date DESC, created_at DESC').all();
  } else if (req.user!.role === 'presenter') {
    rows = db.prepare(`
      SELECT t.* FROM trainings t
      JOIN training_presenters tp ON tp.training_id = t.id
      WHERE tp.user_id = ?
      ORDER BY t.scheduled_date DESC, t.created_at DESC
    `).all(req.user!.id);
  } else {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const trainings = rows.map((t: any) => {
    const presenters = db.prepare(`
      SELECT u.id, u.name, u.email FROM users u
      JOIN training_presenters tp ON tp.user_id = u.id
      WHERE tp.training_id = ?
    `).all(t.id);
    return { ...t, presenters };
  });

  return res.json(trainings);
});

// GET single training
router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const training = getTrainingWithPresenters(db, req.params.id);
  if (!training) return res.status(404).json({ error: 'Training not found' });

  // Presenters can only see if they're tagged
  if (req.user!.role === 'presenter') {
    const isPresenter = training.presenters.some((p: any) => p.id === req.user!.id);
    if (!isPresenter) return res.status(403).json({ error: 'Forbidden' });
  } else if (req.user!.role === 'viewer') {
    return res.status(403).json({ error: 'Forbidden' });
  }

  return res.json(training);
});

// POST create training (admin only)
router.post('/', requireRole('admin'), (req: Request, res: Response) => {
  const { title, description, scheduled_date, topic_area, presenter_ids, notes } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  const db = getDb();
  const id = uuidv4();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO trainings (id, title, description, scheduled_date, topic_area, notes, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, title, description || null, scheduled_date || null, topic_area || null, notes || null, req.user!.id, now, now);

  if (Array.isArray(presenter_ids)) {
    const insertPresenter = db.prepare('INSERT OR IGNORE INTO training_presenters (training_id, user_id) VALUES (?, ?)');
    for (const uid of presenter_ids) {
      insertPresenter.run(id, uid);
    }
  }

  return res.status(201).json(getTrainingWithPresenters(db, id));
});

// PATCH update training (admin only)
router.patch('/:id', requireRole('admin'), (req: Request, res: Response) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM trainings WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Training not found' });

  const { title, description, scheduled_date, status, topic_area, recording_url, notes, presenter_ids } = req.body;
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE trainings SET
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      scheduled_date = COALESCE(?, scheduled_date),
      status = COALESCE(?, status),
      topic_area = COALESCE(?, topic_area),
      recording_url = COALESCE(?, recording_url),
      notes = COALESCE(?, notes),
      updated_at = ?
    WHERE id = ?
  `).run(title, description, scheduled_date, status, topic_area, recording_url, notes, now, req.params.id);

  if (Array.isArray(presenter_ids)) {
    db.prepare('DELETE FROM training_presenters WHERE training_id = ?').run(req.params.id);
    const insertPresenter = db.prepare('INSERT OR IGNORE INTO training_presenters (training_id, user_id) VALUES (?, ?)');
    for (const uid of presenter_ids) {
      insertPresenter.run(req.params.id, uid);
    }
  }

  return res.json(getTrainingWithPresenters(db, req.params.id));
});

// DELETE training (admin only)
router.delete('/:id', requireRole('admin'), (req: Request, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM trainings WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Training not found' });
  return res.json({ success: true });
});

export default router;
