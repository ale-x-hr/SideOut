import { Router, Request, Response } from 'express';
import {
  create_organization,
  get_organization,
  check_org_data,
  get_user_organizations,
  join_organization,
  get_org_members,
  set_member_admin,
  kick_member,
} from '../services/organization';
import { get_user_rooms_for_org, create_room_for_org, get_org_rooms } from '../services/room';
import { get_user } from '../services/auth';

const router = Router();

function extract_token(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  return header.substring(7);
}

router.get('/me', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await get_user_organizations(user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

// If the org is not invite-only, auto-joins the user before returning their rooms.
// Admins get all rooms; regular members only get their joined rooms.
router.get('/:orgCode/rooms', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    await join_organization(req.params.orgCode, user.id);

    const { check_is_admin } = await import('../services/organization');
    const is_admin = await check_is_admin(req.params.orgCode, user.id);

    const result = is_admin
      ? await get_org_rooms(req.params.orgCode)
      : await get_user_rooms_for_org(user.id, req.params.orgCode);

    res.json({ ...result, is_admin });
  } catch (error) {
    const msg = (error as Error).message;
    const status = msg === 'This organization is invite only' ? 403 : 400;
    res.status(status).json({ success: false, error: msg });
  }
});

router.post('/:orgCode/rooms', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await create_room_for_org(req.params.orgCode, user.id, req.body.title);
    res.status(201).json(result);
  } catch (error) {
    const msg = (error as Error).message;
    const status = msg.includes('Only organization admins') ? 403 : 400;
    res.status(status).json({ success: false, error: msg });
  }
});

router.get('/:orgCode/members', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await get_org_members(req.params.orgCode, user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.patch('/:orgCode/members/:memberId', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  const { is_admin } = req.body;
  if (typeof is_admin !== 'boolean') {
    res.status(400).json({ success: false, error: 'is_admin (boolean) is required' });
    return;
  }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await set_member_admin(req.params.orgCode, user.id, req.params.memberId, is_admin);
    res.json(result);
  } catch (error) {
    const msg = (error as Error).message;
    const status = msg.includes('Only admins') ? 403 : 400;
    res.status(status).json({ success: false, error: msg });
  }
});

router.delete('/:orgCode/members/:memberId', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await kick_member(req.params.orgCode, user.id, req.params.memberId);
    res.json(result);
  } catch (error) {
    const msg = (error as Error).message;
    const status = msg.includes('Only admins') ? 403 : 400;
    res.status(status).json({ success: false, error: msg });
  }
});

router.post('/', async (req: Request, res: Response) => {
  const token = extract_token(req);
  if (!token) { res.status(401).json({ success: false, error: 'Authorization required' }); return; }

  const { org_name, org_code } = req.body;
  if (!org_name || !org_code) {
    res.status(400).json({ success: false, error: 'Organization name and code are required' });
    return;
  }

  try {
    const user = await get_user(token);
    if (!user) { res.status(401).json({ success: false, error: 'Invalid token' }); return; }
    const result = await create_organization(org_name, org_code, user.id);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/check', async (req: Request, res: Response) => {
  try {
    const { org_name, org_code } = req.body;
    if (!org_name || !org_code) {
      res.status(400).json({ success: false, error: 'Organization name and code are required' });
      return;
    }
    const result = await check_org_data(org_name, org_code);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const { org_id, org_name, org_code } = req.query;
    if (!org_id && !org_name && !org_code) {
      res.status(400).json({ success: false, error: 'At least one of org_id, org_name, or org_code is required' });
      return;
    }
    const result = await get_organization(org_id as string, org_name as string, org_code as string);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

export default router;
