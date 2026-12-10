import { type Response } from 'express';
import { type AuthRequest } from '../middleware/authMiddleware.js';
import User from '../models/User.js';
import Project from '../models/Project.js';

// GET USER PROFILE & CREDIT BALANCE
export const getUserProfile = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const user = await User.findById(userId).select('-password');

    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to fetch profile' });
  }
};

// GET ALL PROJECTS BELONGING TO LOGGED-IN USER
export const getUserProjects = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;

    // Fetch user projects from MongoDB sorted by newest first
    const projects = await Project.find({ userId }).sort({ updatedAt: -1 });

    res.json({
      projects: projects.map((p) => ({
        ...p.toObject(),
        id: p._id,
      })),
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to fetch user projects' });
  }
};