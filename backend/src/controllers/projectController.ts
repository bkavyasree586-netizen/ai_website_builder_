import {type  Response } from 'express';
import axios from 'axios';
import { type AuthRequest } from '../middleware/authMiddleware.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Conversation from '../models/Conversation.js';
import Version from '../models/Version.js';

// System prompt instructions for OpenRouter AI model
const SYSTEM_PROMPT = `You are an expert full-stack web developer. Generate complete, valid, single-file HTML code with inline Tailwind CSS (using <script src="https://cdn.tailwindcss.com"></script>). Do NOT wrap in markdown backticks or extra text, return ONLY valid HTML code starting with <!DOCTYPE html>.`;

// 1. CREATE NEW PROJECT WITH AI GENERATION
export const createProject = async (req: AuthRequest, res: Response) => {
  try {
    const { prompt } = req.body;
    const userId = req.user?.id;

    if (!prompt) return res.status(400).json({ message: 'Prompt is required' });

    // Find user in MongoDB and verify credit balance
    const user = await User.findById(userId);
    if (!user || user.credits < 5) {
      return res.status(400).json({ message: 'Insufficient credits (5 credits required)' });
    }

    // Deduct 5 credits from user in MongoDB
    user.credits -= 5;
    user.totalCreations += 1;
    await user.save();

    // Create initial Project document in MongoDB
    const newProject = await Project.create({
      name: prompt.slice(0, 30) + '...',
      initialPrompt: prompt,
      userId: user._id,
      currentCode: '',
    });

    // Save initial user prompt conversation in MongoDB
    await Conversation.create({
      projectId: newProject._id,
      role: 'user',
      content: prompt,
    });

    // Call OpenRouter API to generate website HTML code
    const openRouterRes = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'deepseek/deepseek-r1-distill-llama-70b',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const choice = openRouterRes.data.choices?.[0];
    if (!choice?.message?.content || typeof choice.message.content !== 'string') {
      throw new Error('OpenRouter returned an invalid response');
    }

    let generatedCode = choice.message.content;
    // Clean code formatting if wrapper backticks exist
    generatedCode = generatedCode.replace(/```html/g, '').replace(/```/g, '').trim();

    // Save AI response conversation log in MongoDB
    await Conversation.create({
      projectId: newProject._id,
      role: 'assistant',
      content: 'I have generated your initial website design.',
    });

    // Save Version snapshot in MongoDB
    const initialVersion = await Version.create({
      projectId: newProject._id,
      code: generatedCode,
      description: 'Initial AI Generation',
    });

    // Update project with generated code and active version index
    newProject.currentCode = generatedCode;
    newProject.currentVersionIndex = initialVersion._id.toString();
    await newProject.save();

    res.status(201).json({
      message: 'Project created successfully',
      projectId: newProject._id,
      project: newProject,
    });
  } catch (error: any) {
    console.error('Error creating project:', error);
    res.status(500).json({ message: error.message || 'Server error creating project' });
  }
};

// 2. REVISE PROJECT WITH AI CHAT PROMPT
export const reviseProject = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const { message } = req.body;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    // Save user revision prompt in MongoDB
    await Conversation.create({
      projectId: project._id,
      role: 'user',
      content: message,
    });

    // Fetch conversation history from MongoDB for context
    const conversations = await Conversation.find({ projectId: project._id }).sort({ timestamp: 1 });

    const messagesPayload = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Current Code:\n${project.currentCode}` },
      ...conversations.map((c) => ({ role: c.role, content: c.content })),
    ];

    // Call OpenRouter API for code revision
    const openRouterRes = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'deepseek/deepseek-r1-distill-llama-70b',
        messages: messagesPayload,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const choice = openRouterRes.data.choices?.[0];
    if (!choice?.message?.content || typeof choice.message.content !== 'string') {
      throw new Error('OpenRouter returned an invalid response');
    }

    let updatedCode = choice.message.content;
    updatedCode = updatedCode.replace(/```html/g, '').replace(/```/g, '').trim();

    // Save Assistant conversation response in MongoDB
    await Conversation.create({
      projectId: project._id,
      role: 'assistant',
      content: `Applied changes: ${message}`,
    });

    // Save new Version snapshot in MongoDB
    const newVersion = await Version.create({
      projectId: project._id,
      code: updatedCode,
      description: `Revision: ${message}`,
    });

    // Update Project document in MongoDB
    project.currentCode = updatedCode;
    project.currentVersionIndex = newVersion._id.toString();
    await project.save();

    res.json({ message: 'Project revised successfully', project });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to revise project' });
  }
};

// 3. GET SINGLE PROJECT DETAILS (WITH CONVERSATIONS & VERSIONS)
export const getProject = async (req: AuthRequest, res: Response) => {
  try {
   const { projectId } = req.params;

if (typeof projectId !== 'string') {
  return res.status(400).json({ message: 'Invalid projectId' });
}

const project = await Project.findById(projectId);
if (!project) return res.status(404).json({ message: 'Project not found' });

// Fetch associated conversations and version history from MongoDB
const conversations = await Conversation.find({ projectId }).sort({ timestamp: 1 });
const versions = await Version.find({ projectId }).sort({ timestamp: 1 });

    res.json({
      project: {
        ...project.toObject(),
        id: project._id,
        conversations: conversations.map((c) => ({ ...c.toObject(), id: c._id })),
        versions: versions.map((v) => ({ ...v.toObject(), id: v._id })),
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to fetch project' });
  }
};

// 4. SAVE MANUAL CODE EDITS
export const saveProjectCode = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const { code } = req.body;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    // Create new Version snapshot in MongoDB for saved edit
    const newVersion = await Version.create({
      projectId: project._id,
      code,
      description: 'Manual Code Edit',
    });

    project.currentCode = code;
    project.currentVersionIndex = newVersion._id.toString();
    await project.save();

    res.json({ message: 'Project code saved successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to save code' });
  }
};

// 5. ROLLBACK TO HISTORICAL VERSION
export const rollbackVersion = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, versionId } = req.params;

    const version = await Version.findById(versionId);
    if (!version) return res.status(404).json({ message: 'Version not found' });

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    // Update project currentCode to selected version code
    project.currentCode = version.code;
    project.currentVersionIndex = version._id.toString();
    await project.save();

    res.json({ message: 'Version rolled back successfully', project });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to rollback version' });
  }
};

// 6. TOGGLE COMMUNITY PUBLISH STATUS
export const togglePublish = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    project.isPublished = !project.isPublished;
    await project.save();

    res.json({
      message: project.isPublished ? 'Project published' : 'Project unpublished',
      isPublished: project.isPublished,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to update status' });
  }
};

// 7. GET ALL PUBLISHED PROJECTS FOR COMMUNITY GALLERY
export const getPublishedProjects = async (_req: AuthRequest, res: Response) => {
  try {
    const projects = await Project.find({ isPublished: true }).sort({ updatedAt: -1 });
    res.json({
      projects: projects.map((p) => ({ ...p.toObject(), id: p._id })),
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to fetch community projects' });
  }
};

// 8. GET SINGLE PUBLISHED PROJECT CODE FOR PUBLIC VIEW
export const getPublishedProjectById = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const project = await Project.findById(projectId);

    if (!project || !project.isPublished) {
      return res.status(404).json({ message: 'Public project not found' });
    }

    res.json({ code: project.currentCode });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to load public project' });
  }
};

// 9. DELETE PROJECT
export const deleteProject = async (req: AuthRequest, res: Response) => {
  try {
   const { projectId } = req.params;

if (typeof projectId !== 'string') {
  return res.status(400).json({ message: 'Invalid projectId' });
}

// Delete project, conversations, and versions from MongoDB
await Project.findByIdAndDelete(projectId);
await Conversation.deleteMany({ projectId });
await Version.deleteMany({ projectId });

res.json({ message: 'Project deleted successfully' });
} catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to delete project' });
  }
};