import mongoose from 'mongoose';
import type { NextFunction, Response } from 'express';
import axios from 'axios';
import { type AuthRequest } from '../middleware/authMiddleware.js';
import { ApiError } from '../middleware/errorMiddleware.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Conversation from '../models/Conversation.js';
import Version from '../models/Version.js';

const SYSTEM_PROMPT = `Create a polished, responsive website as one complete HTML document.
Return only HTML, starting with <!DOCTYPE html> and ending with </html>. Do not include
Markdown fences, explanations, or <think> tags. Include
<script src="https://cdn.tailwindcss.com"></script> in the head. Use semantic HTML,
accessible controls, and concise content. Prioritize a clear layout, responsive spacing,
and a cohesive visual style.`;

type AiMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

class AiProviderError extends ApiError {
  constructor(message: string, statusCode: number, code: string) {
    super(statusCode, code, message);
    this.name = 'AiProviderError';
  }
}

async function generateWebsiteCode(messages: AiMessage[]): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey || /replace|placeholder|your_/i.test(apiKey)) {
    throw new AiProviderError(
      'AI generation is temporarily unavailable. Please try again later.',
      503,
      'AI_UNAVAILABLE'
    );
  }

  let response;
  try {
    response = await axios.post<{
      choices?: Array<{ message?: { content?: string } }>;
    }>(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model:
          process.env.OPENROUTER_MODEL?.trim() || 'google/gemma-4-26b-a4b-it:free',
        messages,
        max_tokens: 3500,
        temperature: 0.5,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 22_000,
      }
    );
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    const code = axios.isAxiosError(error) ? error.code : undefined;
    console.error('AI provider request failed:', { status, code });
    if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
      throw new AiProviderError('AI generation timed out. Please try again.', 504, 'AI_TIMEOUT');
    }
    if (status === 401 || status === 403) {
      throw new AiProviderError(
        'AI generation is temporarily unavailable. Please try again later.',
        503,
        'AI_UNAVAILABLE'
      );
    }
    if (status === 429) {
      throw new AiProviderError('The AI service is busy. Please try again shortly.', 503, 'AI_BUSY');
    }
    throw new AiProviderError(
      'The AI could not create a site just now. Please try again.',
      502,
      'AI_GENERATION_FAILED'
    );
  }

  const content = response.data.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new AiProviderError(
      'The AI could not create a site just now. Please try again.',
      502,
      'AI_GENERATION_FAILED'
    );
  }

  const withoutThinking = content.replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, '').trim();
  const withoutFences = withoutThinking
    .replace(/^```(?:html)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const htmlStart = /<!doctype\s+html\b|<html\b/i.exec(withoutFences)?.index;
  const htmlEnd = withoutFences.toLowerCase().lastIndexOf('</html>');
  if (htmlStart === undefined || htmlEnd < htmlStart) {
    throw new AiProviderError(
      'The AI could not create a valid website. Please try again.',
      502,
      'AI_INVALID_OUTPUT'
    );
  }

  return withoutFences.slice(htmlStart, htmlEnd + '</html>'.length).trim();
}

function findOwnedProject(projectId: string, userId: string) {
  if (!mongoose.isValidObjectId(projectId)) {
    return Promise.resolve(null);
  }
  return Project.findOne({ _id: projectId, userId });
}

export const createProject = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const userId = req.user?.id;
  let chargeApplied = false;
  let createdProjectId: mongoose.Types.ObjectId | undefined;

  try {
    const prompt = typeof req.body.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt) return res.status(400).json({ message: 'Prompt is required' });
    if (prompt.length > 6000) {
      return res.status(400).json({ message: 'Prompt must be 6000 characters or fewer.' });
    }
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });

    const user = await User.findById(userId).select('credits');
    if (!user) return res.status(401).json({ message: 'User account not found. Please sign in again.' });
    if (user.credits < 5) {
      return res.status(400).json({ message: 'Insufficient credits (5 credits required)' });
    }

    const generatedCode = await generateWebsiteCode([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: prompt },
    ]);

    const chargedUser = await User.findOneAndUpdate(
      { _id: userId, credits: { $gte: 5 } },
      { $inc: { credits: -5, totalCreations: 1 } },
      { new: true }
    );
    if (!chargedUser) {
      return res.status(400).json({ message: 'Insufficient credits (5 credits required)' });
    }
    chargeApplied = true;

    const newProject = await Project.create({
      name: prompt.length > 30 ? `${prompt.slice(0, 30)}...` : prompt,
      initialPrompt: prompt,
      userId: chargedUser._id,
      currentCode: generatedCode,
    });
    createdProjectId = newProject._id;

    await Conversation.create([
      { projectId: newProject._id, role: 'user', content: prompt },
      {
        projectId: newProject._id,
        role: 'assistant',
        content: 'I created the website from your prompt.',
      },
    ]);

    const initialVersion = await Version.create({
      projectId: newProject._id,
      code: generatedCode,
      description: 'Initial AI Generation',
    });
    newProject.currentVersionIndex = initialVersion._id.toString();
    await newProject.save();

    return res.status(201).json({
      message: 'Project created successfully',
      projectId: newProject._id,
      project: newProject,
    });
  } catch (error: unknown) {
    console.error('Error creating project:', error);
    try {
      if (createdProjectId) {
        await Promise.all([
          Conversation.deleteMany({ projectId: createdProjectId }),
          Version.deleteMany({ projectId: createdProjectId }),
          Project.findByIdAndDelete(createdProjectId),
        ]);
      }
    } catch (cleanupError) {
      console.error('Failed to clean up incomplete project creation:', cleanupError);
    }
    if (chargeApplied && userId) {
      try {
        await User.findByIdAndUpdate(userId, {
          $inc: { credits: 5, totalCreations: -1 },
        });
      } catch (refundError) {
        console.error('Failed to refund credits after project creation error:', refundError);
      }
    }
    return next(error);
  }
};

export const reviseProject = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const userId = req.user?.id;
  let chargeApplied = false;
  let userMessageId: mongoose.Types.ObjectId | undefined;
  let assistantMessageId: mongoose.Types.ObjectId | undefined;
  let versionId: mongoose.Types.ObjectId | undefined;
  let project: Awaited<ReturnType<typeof findOwnedProject>> = null;
  let previousCode = '';
  let previousVersionIndex = '';
  let projectUpdated = false;

  try {
    const projectId = req.params.projectId;
    if (typeof projectId !== 'string') {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
    if (!message) return res.status(400).json({ message: 'A revision message is required.' });
    if (message.length > 6000) {
      return res.status(400).json({ message: 'Revision must be 6000 characters or fewer.' });
    }
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });

    project = await findOwnedProject(projectId, userId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const user = await User.findById(userId).select('credits');
    if (!user) return res.status(401).json({ message: 'User account not found. Please sign in again.' });
    if (user.credits < 5) {
      return res.status(400).json({ message: 'Insufficient credits (5 credits required)' });
    }

    const conversations = await Conversation.find({ projectId: project._id }).sort({ timestamp: 1 });
    const messages: AiMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Current Code:\n${project.currentCode}` },
      ...conversations.map((c) => ({ role: c.role, content: c.content })),
      { role: 'user', content: message },
    ];
    const updatedCode = await generateWebsiteCode(messages);

    const chargedUser = await User.findOneAndUpdate(
      { _id: userId, credits: { $gte: 5 } },
      { $inc: { credits: -5 } },
      { new: true }
    );
    if (!chargedUser) {
      return res.status(400).json({ message: 'Insufficient credits (5 credits required)' });
    }
    chargeApplied = true;

    const userMessage = await Conversation.create({
      projectId: project._id,
      role: 'user',
      content: message,
    });
    userMessageId = userMessage._id;

    const assistantMessage = await Conversation.create({
      projectId: project._id,
      role: 'assistant',
      content: `Updated the website based on your request: ${message}`,
    });
    assistantMessageId = assistantMessage._id;

    const newVersion = await Version.create({
      projectId: project._id,
      code: updatedCode,
      description: `Revision: ${message}`,
    });
    versionId = newVersion._id;

    previousCode = project.currentCode;
    previousVersionIndex = project.currentVersionIndex ?? '';
    project.currentCode = updatedCode;
    project.currentVersionIndex = newVersion._id.toString();
    await project.save();
    projectUpdated = true;

    return res.json({ message: 'Project revised successfully', project });
  } catch (error: unknown) {
    console.error('Error revising project:', error);
    try {
      if (projectUpdated && project) {
        project.currentCode = previousCode;
        project.currentVersionIndex = previousVersionIndex;
        await project.save();
      }
    } catch (rollbackError) {
      console.error('Failed to restore project after revision error:', rollbackError);
    }
    try {
      await Promise.all([
        userMessageId ? Conversation.findByIdAndDelete(userMessageId) : Promise.resolve(),
        assistantMessageId ? Conversation.findByIdAndDelete(assistantMessageId) : Promise.resolve(),
        versionId ? Version.findByIdAndDelete(versionId) : Promise.resolve(),
      ]);
    } catch (cleanupError) {
      console.error('Failed to clean up incomplete project revision:', cleanupError);
    }
    if (chargeApplied && userId) {
      try {
        await User.findByIdAndUpdate(userId, { $inc: { credits: 5 } });
      } catch (refundError) {
        console.error('Failed to refund credits after revision error:', refundError);
      }
    }
    return next(error);
  }
};

// 3. GET SINGLE PROJECT DETAILS (WITH CONVERSATIONS & VERSIONS)
export const getProject = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const projectId = req.params.projectId;
    if (typeof projectId !== 'string') {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }
    const project = await findOwnedProject(projectId, userId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const conversations = await Conversation.find({ projectId: project._id }).sort({ timestamp: 1 });
    const versions = await Version.find({ projectId: project._id }).sort({ timestamp: 1 });

    return res.json({
      project: {
        ...project.toObject(),
        id: project._id,
        conversations: conversations.map((c) => ({ ...c.toObject(), id: c._id })),
        versions: versions.map((v) => ({ ...v.toObject(), id: v._id })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const saveProjectCode = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const projectId = req.params.projectId;
    if (typeof projectId !== 'string') {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }
    const { code } = req.body;
    if (typeof code !== 'string') {
      return res.status(400).json({ message: 'Project code must be a string.' });
    }

    const project = await findOwnedProject(projectId, userId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const newVersion = await Version.create({
      projectId: project._id,
      code,
      description: 'Manual Code Edit',
    });

    project.currentCode = code;
    project.currentVersionIndex = newVersion._id.toString();
    await project.save();

    return res.json({
      message: 'Project code saved successfully',
      version: {
        id: newVersion._id,
        code: newVersion.code,
        description: newVersion.description,
        timestamp: newVersion.timestamp,
        projectId: newVersion.projectId,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const rollbackVersion = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const projectId = req.params.projectId;
    const versionId = req.params.versionId;
    if (typeof projectId !== 'string' || typeof versionId !== 'string') {
      return res.status(400).json({ message: 'Invalid project or version ID.' });
    }
    if (!mongoose.isValidObjectId(versionId)) {
      return res.status(404).json({ message: 'Version not found' });
    }
    const project = await findOwnedProject(projectId, userId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const version = await Version.findOne({
      _id: versionId,
      projectId: project._id,
    });
    if (!version) return res.status(404).json({ message: 'Version not found' });

    project.currentCode = version.code;
    project.currentVersionIndex = version._id.toString();
    await project.save();

    return res.json({ message: 'Version rolled back successfully', project });
  } catch (error) {
    return next(error);
  }
};

export const togglePublish = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const projectId = req.params.projectId;
    if (typeof projectId !== 'string') {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }
    const project = await findOwnedProject(projectId, userId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    project.isPublished = !project.isPublished;
    await project.save();

    return res.json({
      message: project.isPublished ? 'Project published' : 'Project unpublished',
      isPublished: project.isPublished,
    });
  } catch (error) {
    return next(error);
  }
};

// 7. GET ALL PUBLISHED PROJECTS FOR COMMUNITY GALLERY
export const getPublishedProjects = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const projects = await Project.find({ isPublished: true }).sort({ updatedAt: -1 });
    res.json({
      projects: projects.map((p) => ({ ...p.toObject(), id: p._id })),
    });
  } catch (error) {
    return next(error);
  }
};

// 8. GET SINGLE PUBLISHED PROJECT CODE FOR PUBLIC VIEW
export const getPublishedProjectById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { projectId } = req.params;
    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(404).json({ message: 'Public project not found' });
    }
    const project = await Project.findById(projectId);

    if (!project || !project.isPublished) {
      return res.status(404).json({ message: 'Public project not found' });
    }

    return res.json({ code: project.currentCode });
  } catch (error) {
    return next(error);
  }
};

export const deleteProject = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Authentication required.' });
    const projectId = req.params.projectId;
    if (typeof projectId !== 'string') {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }
    const project = await findOwnedProject(projectId, userId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    await Promise.all([
      Conversation.deleteMany({ projectId: project._id }),
      Version.deleteMany({ projectId: project._id }),
      Project.deleteOne({ _id: project._id, userId }),
    ]);

    return res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    return next(error);
  }
};