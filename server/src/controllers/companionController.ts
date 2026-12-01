import { NextFunction, Response } from 'express';
import { env } from '../config/env';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { ChatbotPreference } from '../models/ChatbotPreference';
import { ChatConversation } from '../models/ChatConversation';
import { ChatMessage } from '../models/ChatMessage';
import { Employee } from '../models/Employee';
import { generateCompanionReply } from '../services/aiService';
import { AppError } from '../utils/AppError';
import {
  createConversationSchema,
  sendMessageSchema,
  updatePreferenceSchema,
} from '../validators/companionValidators';

async function getOrCreatePreferences(employeeId: AuthenticatedRequest['employeeId']) {
  let pref = await ChatbotPreference.findOne({ employeeId });
  if (!pref) {
    pref = await ChatbotPreference.create({
      employeeId,
      botName: 'Nova',
      tone: 'balanced',
    });
  }
  return pref;
}

export async function getCompanionStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [preference, conversations] = await Promise.all([
      getOrCreatePreferences(req.employeeId!),
      ChatConversation.find({ employeeId: req.employeeId! }).sort({ lastMessageAt: -1 }),
    ]);

    res.json({
      success: true,
      data: {
        preference,
        conversations,
        aiConfigured: Boolean(env.AI_API_KEY && env.AI_API_KEY !== 'your_llm_api_key_here'),
        provider: env.AI_PROVIDER,
        model: env.AI_MODEL,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCompanionPreference(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updatePreferenceSchema.parse(req.body);
    const preference = await ChatbotPreference.findOneAndUpdate(
      { employeeId: req.employeeId! },
      { $set: parsed },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ success: true, data: preference });
  } catch (err) {
    next(err);
  }
}

export async function createConversation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createConversationSchema.parse(req.body || {});
    const conversation = await ChatConversation.create({
      employeeId: req.employeeId!,
      title: parsed.title || 'New Conversation',
      lastMessageAt: new Date(),
    });
    res.status(201).json({ success: true, data: conversation });
  } catch (err) {
    next(err);
  }
}

export async function getConversationMessages(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const conversation = await ChatConversation.findOne({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });
    if (!conversation) {
      throw new AppError('Conversation not found.', 404);
    }

    const messages = await ChatMessage.find({
      conversationId: conversation._id,
      employeeId: req.employeeId!,
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      data: { conversation, messages },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteConversation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const conversation = await ChatConversation.findOne({
      _id: req.params.id,
      employeeId: req.employeeId!,
    });
    if (!conversation) {
      throw new AppError('Conversation not found.', 404);
    }

    await ChatMessage.deleteMany({
      conversationId: conversation._id,
      employeeId: req.employeeId!,
    });
    await conversation.deleteOne();

    res.json({ success: true, message: 'Conversation deleted.' });
  } catch (err) {
    next(err);
  }
}

export async function sendMessage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = sendMessageSchema.parse(req.body);
    const employeeId = req.employeeId!;

    const [conversation, preference, employee] = await Promise.all([
      ChatConversation.findOne({ _id: req.params.id, employeeId }),
      getOrCreatePreferences(employeeId),
      Employee.findById(employeeId),
    ]);

    if (!conversation) {
      throw new AppError('Conversation not found.', 404);
    }
    if (!employee) {
      throw new AppError('Employee not found.', 404);
    }

    const previousMessages = await ChatMessage.find({
      conversationId: conversation._id,
      employeeId,
    })
      .sort({ createdAt: 1 })
      .limit(40);

    const history = previousMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // Call real LLM API before persisting messages (or persist user message cleanly)
    const aiResult = await generateCompanionReply(
      {
        botName: preference.botName,
        tone: preference.tone,
        employeeName: employee.name,
        jobTitle: employee.jobTitle,
        department: employee.department,
      },
      history,
      parsed.content
    );

    const userMsg = await ChatMessage.create({
      employeeId,
      conversationId: conversation._id,
      role: 'user',
      content: parsed.content,
      intentType: aiResult.intentType,
    });

    const assistantMsg = await ChatMessage.create({
      employeeId,
      conversationId: conversation._id,
      role: 'assistant',
      content: aiResult.reply,
      intentType: aiResult.intentType,
      modelUsed: aiResult.modelUsed,
    });

    // Auto-title conversation on first exchange
    if (previousMessages.length === 0 && conversation.title === 'New Conversation') {
      const trimmed = parsed.content.replace(/\s+/g, ' ').trim();
      conversation.title = trimmed.length > 48 ? `${trimmed.slice(0, 48)}...` : trimmed;
    }
    conversation.lastMessageAt = new Date();
    await conversation.save();

    res.status(201).json({
      success: true,
      data: {
        conversation,
        userMessage: userMsg,
        assistantMessage: assistantMsg,
      },
    });
  } catch (err) {
    next(err);
  }
}
