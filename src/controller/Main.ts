import { PrismaClient } from '@prisma/client';
import axios, { AxiosInstance } from 'axios';
import { 
  KredentUser, 
  CreditApplication, 
  WhatsAppPayload, 
  AgentState,
  DashboardMetrics 
} from '../types';

/**
 * Main Controller for Kredent.ai
 * Orchestrates communication between the Next.js Frontend, FastAPI Backend, 
 * and the Agentic State layer.
 */
export class MainController {
  private prisma: PrismaClient;
  private apiGateway: AxiosInstance;
  private readonly FASTAPI_URL = process.env.BACKEND_API_SERVICE_URL || 'http://localhost:8000';

  constructor() {
    this.prisma = new PrismaClient();
    this.apiGateway = axios.create({
      baseURL: this.FASTAPI_URL,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': process.env.INTERNAL_SERVICE_SECRET || '',
      },
    });
  }

  /**
   * Triggers the multi-agent workforce (CrewAI) to analyze a credit application.
   */
  async initiateCreditAnalysis(userId: string, applicationId: string): Promise<{ status: string; taskId: string }> {
    try {
      const application = await this.prisma.credit_applications.findUnique({
        where: { id: applicationId },
        include: { users: true }
      });

      if (!application) throw new Error('Application not found');

      // Call FastAPI endpoint which triggers CrewAI Agent Workflow
      const response = await this.apiGateway.post('/api/v1/analyze-credit', {
        user_id: userId,
        application_id: applicationId,
        context: application.metadata,
      });

      await this.prisma.credit_applications.update({
        where: { id: applicationId },
        data: { status: 'processing' }
      });

      return response.data;
    } catch (error) {
      console.error('[MainController.initiateCreditAnalysis]', error);
      throw new Error('Failed to initiate credit analysis workforce');
    }
  }

  /**
   * Handles incoming WhatsApp messages via Interakt Bridge.
   * Routes messages to the LangGraph Orchestrator for stateful conversation.
   */
  async handleIncomingWhatsApp(payload: WhatsAppPayload): Promise<void> {
    const { contactPhoneNumber, messageText } = payload;

    try {
      const user = await this.prisma.users.findUnique({
        where: { whatsapp_phone: contactPhoneNumber }
      });

      if (!user) {
        // Handle onboarding flow for new WhatsApp users
        await this.apiGateway.post('/api/v1/whatsapp/webhook', {
          type: 'NEW_USER_ONBOARDING',
          phone: contactPhoneNumber,
          text: messageText
        });
        return;
      }

      // Route to LangGraph Agent State Orchestrator
      await this.apiGateway.post('/api/v1/whatsapp/webhook', {
        user_id: user.id,
        thread_id: user.id, // Using user ID as thread ID for persistent state
        message: messageText,
        metadata: { source: 'whatsapp' }
      });

    } catch (error) {
      console.error('[MainController.handleIncomingWhatsApp]', error);
    }
  }

  /**
   * Aggregates data for the Next.js Dashboard.
   * Combines relational data with RAG-based insights from pgvector.
   */
  async getUserDashboardData(userId: string): Promise<DashboardMetrics> {
    try {
      const [user, applications] = await Promise.all([
        this.prisma.users.findUnique({ where: { id: userId } }),
        this.prisma.credit_applications.findMany({
          where: { user_id: userId },
          orderBy: { created_at: 'desc' }
        })
      ]);

      if (!user) throw new Error('User not found');

      // Fetch latest agent summary from RAG store (pgvector) via FastAPI
      const ragResponse = await this.apiGateway.get(`/api/v1/user/dashboard?user_id=${userId}`);
      
      return {
        profile: {
          email: user.email,
          kycStatus: user.kyc_status,
          whatsapp: user.whatsapp_phone
        },
        applications: applications.map(app => ({
          id: app.id,
          riskScore: Number(app.risk_score),
          status: app.status,
          summary: app.agent_summary
        })),
        insights: ragResponse.data.insights || []
      };
    } catch (error) {
      console.error('[MainController.getUserDashboardData]', error);
      throw error;
    }
  }

  /**
   * Processes document uploads and initiates pgvector embedding generation.
   */
  async handleDocumentProcessing(userId: string, applicationId: string, fileData: { url: string; type: string }): Promise<void> {
    try {
      // 1. Update Application status
      await this.prisma.credit_applications.update({
        where: { id: applicationId },
        data: { status: 'document_parsing' }
      });

      // 2. Trigger FastAPI OCR and Vectorization pipeline
      // This will chunk the PDF and store in document_embeddings table
      await this.apiGateway.post('/api/v1/documents/upload', {
        user_id: userId,
        application_id: applicationId,
        file_url: fileData.url,
        source_type: fileData.type
      });

    } catch (error) {
      console.error('[MainController.handleDocumentProcessing]', error);
      throw new Error('Document processing pipeline failed');
    }
  }

  /**
   * Synchronizes the frontend UI with the current LangGraph state snapshot.
   * Useful for Human-In-The-Loop (HITL) approval steps.
   */
  async getAgentInteractionState(userId: string): Promise<AgentState> {
    try {
      const history = await this.prisma.conversation_history.findFirst({
        where: { user_id: userId },
        orderBy: { last_message: 'desc' }
      });

      if (!history) return { state: 'idle', requires_intervention: false };

      return {
        threadId: history.thread_id,
        state: history.state_snapshot,
        lastMessage: history.last_message,
        requires_intervention: (history.state_snapshot as any)?.next_step === 'HUMAN_APPROVAL'
      };
    } catch (error) {
      console.error('[MainController.getAgentInteractionState]', error);
      return { state: 'error', requires_intervention: false };
    }
  }
}

export default new MainController();