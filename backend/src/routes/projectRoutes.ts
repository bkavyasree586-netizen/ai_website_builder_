import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  createProject,
  reviseProject,
  getProject,
  saveProjectCode,
  rollbackVersion,
  togglePublish,
  getPublishedProjects,
  getPublishedProjectById,
  deleteProject,
} from '../controllers/projectController.js';

const router = Router();

// Public routes (no auth required)
router.get('/published/all', getPublishedProjects);
router.get('/published/:projectId', getPublishedProjectById);

// Protected routes (requires logged-in user)
router.post('/create', requireAuth, createProject);
router.post('/revision/:projectId', requireAuth, reviseProject);
router.get('/:projectId', requireAuth, getProject);
router.put('/save/:projectId', requireAuth, saveProjectCode);
router.post('/rollback/:projectId/:versionId', requireAuth, rollbackVersion);
router.patch('/publish-toggle/:projectId', requireAuth, togglePublish);
router.delete('/:projectId', requireAuth, deleteProject);

export default router;