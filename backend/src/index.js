import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import schoolCaseRoutes from './routes/schoolCase.js';

const app = express();

// An origin has no path: https://user.github.io/repo/ becomes https://user.github.io
const clientOrigin = new URL(process.env.CLIENT_URL || 'http://localhost:5173').origin;

app.use(
  cors({
    origin: clientOrigin,
    credentials: true
  })
);
app.use(express.json({ limit: '8mb' }));


app.use('/api/auth', authRoutes);
app.use('/api/school-case', schoolCaseRoutes);

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    app.listen(PORT, () => console.log(`🟢 Servidor en puerto ${PORT} 🟢`));
  })
  .catch((err) => {
    console.error('Error conectando a MongoDB:', err.message);
    process.exit(1);
  });
