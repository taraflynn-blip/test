import express from 'express';
import cors from 'cors';
import path from 'path';
import { getDb } from './db/database';
import authRouter from './routes/auth';
import usersRouter from './routes/users';
import trainingsRouter from './routes/trainings';
import topicsRouter from './routes/topics';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Initialize DB on startup
getDb();

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/trainings', trainingsRouter);
app.use('/api/topics', topicsRouter);

// Serve static client build in production
const clientBuildPath = path.join(__dirname, '../../client/dist');
app.use(express.static(clientBuildPath));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientBuildPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`TGIT Training Tracker running on http://localhost:${PORT}`);
});

export default app;
