import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { authRouter } from './routes/auth.js';
import { catalogsRouter } from './routes/catalogs.js';
import { materialsRouter } from './routes/materials.js';
import { importRouter } from './routes/import.js';
import { dedupRouter } from './routes/dedup.js';
import { errorHandler } from './middleware/error.js';

const app = express();
app.use(cors({ origin: config.FRONTEND_ORIGIN }));
app.use(express.json({ limit: '8mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRouter);
app.use('/api/catalogs', catalogsRouter);
app.use('/api', materialsRouter);
app.use('/api', importRouter);
app.use('/api', dedupRouter);

app.use(errorHandler);

app.listen(config.PORT, () => {
  console.log(`EduCatalog API listening on http://localhost:${config.PORT}`);
});