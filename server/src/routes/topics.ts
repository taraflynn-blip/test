import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/database';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticate);

function getTopicWithVotes(db: any, topicId: string, userId: string) {
  const topic = db.prepare(`
    SELECT ti.*, u.name as submitter_name
    FROM topic_ideas ti
    JOIN users u ON u.id = ti.submitted_by
    WHERE ti.id = ?
  `).get(topicId);
  if (!topic) return null;

  const votes = db.prepare(`
    SELECT COALESCE(SUM(vote), 0) as score,
           COUNT(CASE WHEN vote = 1 THEN 1 END) as upvotes,
           COUNT(CASE WHEN vote = -1 THEN 1 END) as downvotes
    FROM topic_votes WHERE topic_id = ?
  `).get(topicId) as any;

  const userVote = db.prepare(
    'SELECT vote FROM topic_votes WHERE topic_id = ? AND user_id = ?'
  ).get(topicId, userId) as any;

  return { ...topic, ...votes, user_vote: userVote?.vote ?? 0 };
}

// GET all topics (all authenticated users)
router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const topics = db.prepare(`
    SELECT ti.id FROM topic_ideas ti ORDER BY ti.created_at DESC
  `).all() as any[];

  const result = topics.map((t: any) => getTopicWithVotes(db, t.id, req.user!.id));
  return res.json(result);
});

// POST submit new topic (all authenticated users)
router.post('/', (req: Request, res: Response) => {
  const { title, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  const db = getDb();
  const id = uuidv4();
  db.prepare(
    'INSERT INTO topic_ideas (id, title, description, submitted_by) VALUES (?, ?, ?, ?)'
  ).run(id, title, description || null, req.user!.id);

  return res.status(201).json(getTopicWithVotes(db, id, req.user!.id));
});

// POST vote on topic (all authenticated users)
router.post('/:id/vote', (req: Request, res: Response) => {
  const { vote } = req.body;
  if (vote !== 1 && vote !== -1 && vote !== 0) {
    return res.status(400).json({ error: 'Vote must be 1, -1, or 0 (to remove vote)' });
  }

  const db = getDb();
  const topic = db.prepare('SELECT id FROM topic_ideas WHERE id = ?').get(req.params.id);
  if (!topic) return res.status(404).json({ error: 'Topic not found' });

  if (vote === 0) {
    db.prepare('DELETE FROM topic_votes WHERE topic_id = ? AND user_id = ?').run(req.params.id, req.user!.id);
  } else {
    db.prepare(`
      INSERT INTO topic_votes (topic_id, user_id, vote)
      VALUES (?, ?, ?)
      ON CONFLICT(topic_id, user_id) DO UPDATE SET vote = excluded.vote
    `).run(req.params.id, req.user!.id, vote);
  }

  return res.json(getTopicWithVotes(db, req.params.id, req.user!.id));
});

// PATCH update topic status (admin only)
router.patch('/:id/status', requireRole('admin'), (req: Request, res: Response) => {
  const { status } = req.body;
  if (!['open', 'approved', 'rejected', 'scheduled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const db = getDb();
  const result = db.prepare('UPDATE topic_ideas SET status = ? WHERE id = ?').run(status, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Topic not found' });

  return res.json(getTopicWithVotes(db, req.params.id, req.user!.id));
});

// DELETE topic (admin only)
router.delete('/:id', requireRole('admin'), (req: Request, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM topic_ideas WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Topic not found' });
  return res.json({ success: true });
});

export default router;
