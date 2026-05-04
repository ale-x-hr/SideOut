import { Router, Request, Response } from 'express';
import { get_room_teams, create_team, join_team, get_team, leave_team } from '../services/team';
import { get_user } from '../services/auth';

const router = Router();

function extract_token(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  return header.substring(7);
}

router.get('/room/:code', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await get_room_teams(req.params.code, user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/room/:code', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  const { team_name, invite_only } = req.body;
  if (!team_name) { res.status(400).json({ success: false, error: 'team_name is required' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await create_team(req.params.code, user.id, team_name, invite_only ?? false);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.get('/:teamId', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  const team_id = parseInt(req.params.teamId, 10);
  if (isNaN(team_id)) { res.status(400).json({ success: false, error: 'Invalid team ID' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await get_team(team_id, user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/:teamId/leave', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  const team_id = parseInt(req.params.teamId, 10);
  if (isNaN(team_id)) { res.status(400).json({ success: false, error: 'Invalid team ID' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await leave_team(team_id, user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/:teamId/join', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  const team_id = parseInt(req.params.teamId, 10);
  if (isNaN(team_id)) { res.status(400).json({ success: false, error: 'Invalid team ID' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await join_team(team_id, user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

export default router;
