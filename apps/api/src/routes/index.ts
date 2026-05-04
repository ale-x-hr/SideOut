import { Router } from 'express';
import auth_routes from './auth';
import health_routes from './health';
import room_routes from './room';
import team_routes from './team';
import organization_routes from './organization';

const router = Router();

router.use('/auth', auth_routes);
router.use('/health', health_routes);
router.use('/rooms', room_routes);
router.use('/teams', team_routes);
router.use('/organizations', organization_routes);

export default router;
