import bcrypt from 'bcryptjs';
import type { NextFunction, Response } from 'express';
import { type AuthRequest } from '../middleware/authMiddleware.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Conversation from '../models/Conversation.js';
import Version from '../models/Version.js';
import Transaction from '../models/Transaction.js';

// GET USER PROFILE & CREDIT BALANCE
export const getUserProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const user = await User.findById(userId);

    if (!user) return res.status(404).json({ message: 'User not found' });

    return res.json({ user });
  } catch (error) {
    return next(error);
  }
};

// GET ALL PROJECTS BELONGING TO LOGGED-IN USER
export const getUserProjects = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;

    // Fetch user projects from MongoDB sorted by newest first
    const projects = await Project.find({ userId }).sort({ updatedAt: -1 });

    return res.json({
      projects: projects.map((p) => ({
        ...p.toObject(),
        id: p._id,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

export const changePassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!currentPassword || newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72) {
      return res.status(400).json({
        message: 'Enter your current password and a new password between 8 and 72 bytes.',
      });
    }

    const user = await User.findById(userId).select('+password');
    if (!user) return res.status(404).json({ message: 'Account not found.' });
    if (!(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(400).json({ message: 'Your current password is incorrect.' });
    }
    if (await bcrypt.compare(newPassword, user.password)) {
      return res.status(400).json({ message: 'Choose a password you have not used before.' });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();
    return res.json({ message: 'Password updated successfully.' });
  } catch (error) {
    return next(error);
  }
};

export const deleteAccount = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) return res.status(400).json({ message: 'Enter your password to delete your account.' });

    const user = await User.findById(userId).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ message: 'The password you entered is incorrect.' });
    }

    const projects = await Project.find({ userId }).select('_id');
    const projectIds = projects.map((project) => project._id);
    await Promise.all([
      Conversation.deleteMany({ projectId: { $in: projectIds } }),
      Version.deleteMany({ projectId: { $in: projectIds } }),
      Project.deleteMany({ userId }),
      Transaction.deleteMany({ userId }),
      User.findByIdAndDelete(userId),
    ]);

    return res.json({ message: 'Your account and associated data have been deleted.' });
  } catch (error) {
    return next(error);
  }
};