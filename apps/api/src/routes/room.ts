import { Router, Request, Response } from 'express';
import { create_room, get_room, join_room, leave_room, get_user_rooms, update_room } from '../services/room';
import { get_user } from '../services/auth';

const router = Router();

function extract_token(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  return header.substring(7);
}

// /me has to come before /:code or express will treat 'me' as a room code
router.get('/me', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await get_user_rooms(user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const result = await create_room();
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.get('/:code', async (req: Request, res: Response) => {
  try {
    const result = await get_room(req.params.code);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.patch('/:code', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  const { status, title, reg_start } = req.body;
  const updates: Record<string, unknown> = {};
  if (status    !== undefined) updates.status    = status;
  if (title     !== undefined) updates.title     = title;
  if (reg_start !== undefined) updates.reg_start = reg_start;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ success: false, error: 'No updatable fields provided' });
    return;
  }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await update_room(req.params.code, user.id, updates);
    res.json(result);
  } catch (error) {
    const msg = (error as Error).message;
    const status_code = msg.includes('Only organization admins') ? 403 : 400;
    res.status(status_code).json({ success: false, error: msg });
  }
});

router.post('/:code/join', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await join_room(req.params.code, user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/:code/leave', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await leave_room(req.params.code, user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

export default router;
