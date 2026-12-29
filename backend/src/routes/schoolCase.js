import express from 'express';
import authMiddleware from '../middleware/auth.js';
import * as service from '../services/schoolCaseService.js';

const router = express.Router();
router.use(authMiddleware);

// The owner always comes from the verified session, never from the request body or URL.
const handle = (action, status = 200) => async (req, res) => {
  try {
    res.status(status).json(await action(req.user.id, req));
  } catch (error) {
    if (error instanceof service.SchoolCaseError) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error('School Case:', error);
    res.status(500).json({ message: 'Error en School Case' });
  }
};

router.get('/', handle(ownerId => service.getSchoolCase(ownerId)));
router.post('/sets', handle((ownerId, req) => service.createStudySet(ownerId, req.body), 201));
router.put('/sets/:setId', handle((ownerId, req) => service.updateStudySet(ownerId, req.params.setId, req.body)));
router.delete('/sets/:setId', handle((ownerId, req) => service.deleteStudySet(ownerId, req.params.setId)));
router.patch('/sets/:setId/progress', handle((ownerId, req) => service.saveProgress(ownerId, req.params.setId, req.body)));
router.post('/sets/:setId/share', handle((ownerId, req) => service.createShare(ownerId, req.params.setId), 201));
router.get('/shares/:shareId', handle((_ownerId, req) => service.getShare(req.params.shareId)));
router.post('/shares/:shareId/clone', handle((ownerId, req) => service.cloneShare(ownerId, req.params.shareId), 201));

export default router;
