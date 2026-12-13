import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { validateEnvironment } from './config/environment.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import projectRoutes from './routes/projectRoutes.js';
import userRoutes from './routes/userRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { stripeWebhook } from './controllers/stripeController.js';

// Load environment variables from .env file
dotenv.config();

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      // 1. Define allowed origins (strip trailing slashes)
      const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      const configuredOrigins = rawClientUrl
        .split(',')
        .map((value) => value.trim().replace(/\/+$/, ''));

      // 2. Normalize incoming request origin
      const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : null;

      // Allow requests with no origin (like mobile apps, curl, or Postman)
      if (!normalizedOrigin || configuredOrigins.includes(normalizedOrigin)) {
        callback(null, true);
        return;
      }

      // Log the rejected origin to Render console for debugging
      console.error(`❌ CORS Blocked Origin: "${origin}". Allowed origins:`, configuredOrigins);
      
      // Pass false instead of throwing a raw Error object
      callback(null, false);
    },
    credentials: true,
  })
);

// ⚠️ Stripe Webhook Route (MUST use express.raw for signature verification)
app.post(
  '/api/stripe/webhook',
  express.raw({ type: 'application/json' }),
  stripeWebhook
);

// Standard Body Parser Middleware for JSON payloads
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Register API Routes
app.use('/api/project', projectRoutes);
app.use('/api/user', userRoutes);
app.use('/api/auth', authRoutes);

// Root health check endpoint
app.get('/', (_req, res) => {
  res.send('MERN AI Website Builder Backend API is running...');
});

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  const environment = validateEnvironment();
  await connectDB();
  app.listen(environment.port, () => {
    console.log(`Server running on http://localhost:${environment.port}`);
  });
}

void startServer().catch((error: unknown) => {
  console.error(
    'Server startup failed:',
    error instanceof Error ? error.message : 'Unknown startup error'
  );
  process.exitCode = 1;
});