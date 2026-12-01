import { Router } from 'express';
import {
  createLearningActivity,
  createTodo,
  createWorkTask,
  deleteLearningActivity,
  deleteTodo,
  deleteWorkTask,
  getDashboardOverview,
  getMotivation,
  getTodos,
  updateLearningActivity,
  updateTodo,
  updateWorkTask,
} from '../controllers/dashboardController';
import { requireAuth } from '../middleware/authMiddleware';

const router = Router();
router.use(requireAuth);

router.get('/overview', getDashboardOverview);
router.get('/motivation', getMotivation);

router.post('/work-tasks', createWorkTask);
router.patch('/work-tasks/:id', updateWorkTask);
router.delete('/work-tasks/:id', deleteWorkTask);

router.post('/learning-activities', createLearningActivity);
router.patch('/learning-activities/:id', updateLearningActivity);
router.delete('/learning-activities/:id', deleteLearningActivity);

router.get('/todos', getTodos);
router.post('/todos', createTodo);
router.patch('/todos/:id', updateTodo);
router.delete('/todos/:id', deleteTodo);

export default router;
