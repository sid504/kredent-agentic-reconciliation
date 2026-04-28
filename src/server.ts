import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
const port = process.env.PORT || 8000;

// Configure Multer for document uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, JPEG, and PNG are allowed.'));
    }
  },
});

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/**
 * @route   GET /health
 * @desc    Health check endpoint
 */
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

/**
 * @route   POST /api/v1/whatsapp/webhook
 * @desc    Receives incoming messages from Interakt to trigger LangGraph workflows
 */
app.post('/api/v1/whatsapp/webhook', async (req: Request, res: Response) => {
  try {
    const payload = req.body;
    
    // Validate Interakt payload signature (Pseudo-logic)
    // if (!verifyInteraktSignature(req)) return res.status(401).send();

    console.log(`[WhatsApp Webhook] Received message from: ${payload.customer?.phoneNumber}`);
    
    // Logic: Trigger LangGraph state orchestrator via Internal API or SDK
    // await langGraphClient.sendMessage(payload);

    res.status(200).json({ message: 'Webhook received' });
  } catch (error) {
    console.error('Webhook Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * @route   POST /api/v1/analyze-credit
 * @desc    Initiates CrewAI agents to process financial documents
 */
app.post('/api/v1/analyze-credit', async (req: Request, res: Response) => {
  const { userId, applicationId } = req.body;

  if (!userId || !applicationId) {
    return res.status(400).json({ error: 'Missing userId or applicationId' });
  }

  try {
    // Logic: Trigger CrewAI workforce (Financial Researcher, Risk Analyst)
    // This usually involves a background job or an async call to the Python service
    console.log(`[CrewAI] Initiating analysis for Application: ${applicationId}`);
    
    res.status(202).json({ 
      status: 'processing', 
      message: 'Credit analysis workforce initiated',
      jobId: uuidv4() 
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to start analysis' });
  }
});

/**
 * @route   GET /api/v1/chat/stream
 * @desc    Server-Sent Events (SSE) for real-time agent interaction
 */
app.get('/api/v1/chat/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const threadId = req.query.threadId;

  // Mock SSE stream for agent updates
  const interval = setInterval(() => {
    const data = JSON.stringify({ 
      agent: 'Risk Analyst', 
      message: 'Processing tax returns...', 
      timestamp: new Date() 
    });
    res.write(`data: ${data}\n\n`);
  }, 3000);

  req.on('close', () => {
    clearInterval(interval);
    res.end();
  });
});

/**
 * @route   POST /api/v1/documents/upload
 * @desc    Handles file uploads, OCR triggering, and pgvector storage
 */
app.post('/api/v1/documents/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { applicationId, documentType } = req.body;

    console.log(`[Storage] Processing ${req.file.originalname} for App: ${applicationId}`);

    // 1. Upload to S3/Cloud Storage
    // 2. Trigger OCR Service
    // 3. Store chunks in PostgreSQL + pgvector
    
    res.status(201).json({
      documentId: uuidv4(),
      status: 'uploaded',
      message: 'Document received and queued for vectorization'
    });
  } catch (error) {
    res.status(500).json({ error: 'Upload processing failed' });
  }
});

/**
 * @route   GET /api/v1/user/dashboard
 * @desc    Fetches consolidated credit metrics and application status
 */
app.get('/api/v1/user/dashboard', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    // Database interaction (Pseudo-logic)
    // const metrics = await db.credit_applications.findMany({ where: { user_id: userId } });

    res.status(200).json({
      summary: {
        activeApplications: 1,
        kycStatus: 'verified',
        overallRiskScore: 742
      },
      recentActivity: [
        { id: 1, type: 'document_upload', status: 'completed', date: new Date() },
        { id: 2, type: 'agent_review', status: 'in_progress', date: new Date() }
      ]
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Generic Error Handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start Server
app.listen(port, () => {
  console.log(`
    🚀 Kredent.ai Backend API 
    Version: 1.0.0
    Port: ${port}
    Environment: ${process.env.NODE_ENV || 'development'}
  `);
});

export default app;