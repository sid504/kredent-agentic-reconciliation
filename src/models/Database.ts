import { Pool, PoolConfig } from 'pg';

/**
 * Kredent.ai Database Configuration & Models
 * Technology: PostgreSQL + pgvector
 */

export type KYCStatus = 'pending' | 'verified' | 'rejected';

export interface User {
  id: string;
  whatsapp_phone: string;
  email: string;
  kyc_status: KYCStatus;
  created_at: Date;
}

export interface CreditApplication {
  id: string;
  user_id: string;
  risk_score: number;
  agent_summary: string;
  status: string;
  metadata: Record<string, any>;
}

export interface DocumentEmbedding {
  id: string;
  application_id: string;
  content_chunk: string;
  embedding: number[]; // 1536 dimensions for OpenAI/standard embeddings
  source_type: string;
}

export interface ConversationHistory {
  thread_id: string;
  user_id: string;
  state_snapshot: Record<string, any>;
  last_message: string;
}

const poolConfig: PoolConfig = {
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
};

// Singleton pool instance for Next.js 15
const globalForPg = global as unknown as { pool: Pool };
export const pool = globalForPg.pool || new Pool(poolConfig);

if (process.env.NODE_ENV !== 'production') globalForPg.pool = pool;

/**
 * Initializes the database schema including the pgvector extension.
 * This logic ensures all tables and enums match the Kredent.ai architecture.
 */
export async function initializeDatabase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Enable pgvector extension for RAG capabilities
    await client.query('CREATE EXTENSION IF NOT EXISTS vector');

    // Create KYC Status Enum
    await client.query(`
      DO $$ BEGIN
        CREATE TYPE kyc_status_type AS ENUM ('pending', 'verified', 'rejected');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Users Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        whatsapp_phone VARCHAR(20) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        kyc_status kyc_status_type DEFAULT 'pending',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Credit Applications Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS credit_applications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        risk_score DECIMAL(5,2),
        agent_summary TEXT,
        status VARCHAR(50) NOT NULL,
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Document Embeddings Table (Vector Store)
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_embeddings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        application_id UUID REFERENCES credit_applications(id) ON DELETE CASCADE,
        content_chunk TEXT NOT NULL,
        embedding vector(1536),
        source_type VARCHAR(50),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Conversation History Table (LangGraph State Store)
    await client.query(`
      CREATE TABLE IF NOT EXISTS conversation_history (
        thread_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        state_snapshot JSONB NOT NULL,
        last_message TEXT,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Indexes for performance
    await client.query('CREATE INDEX IF NOT EXISTS idx_users_whatsapp ON users(whatsapp_phone)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_embeddings_app_id ON document_embeddings(application_id)');
    
    await client.query('COMMIT');
    console.log('Kredent.ai Database initialized successfully.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Failed to initialize Kredent.ai Database:', error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Utility to execute queries with the pooled connection
 */
export async function query<T = any>(text: string, params?: any[]) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  
  if (process.env.DEBUG_DB) {
    console.log('Executed query', { text, duration, rows: res.rowCount });
  }
  
  return res;
}

export default {
  pool,
  query,
  initializeDatabase,
};