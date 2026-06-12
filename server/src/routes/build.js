import { Router } from 'express';
import {
  getBuild,
  addToBuild,
  removeFromBuild,
  clearBuild,
} from '../controllers/buildController.js';
import { requireUser } from '../middleware/auth.js';

const router = Router();

// Every build route requires a logged-in shopper.
router.use(requireUser);

router.get('/', getBuild);
router.post('/', addToBuild);
router.delete('/', clearBuild);
router.delete('/:productId', removeFromBuild);

export default router;
