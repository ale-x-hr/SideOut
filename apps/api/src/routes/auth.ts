import { Router, Request, Response } from 'express';
import {
  initiate_signup,
  complete_signup,
  check_username,
  login,
  logout,
  get_user,
  refresh_token,
  request_password_reset,
  confirm_password_reset,
} from '../services/auth';

const router = Router();

router.post('/signup/initiate', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, error: 'Email and password are required' });
      return;
    }
    const result = await initiate_signup(email, password);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/signup/complete', async (req: Request, res: Response) => {
  try {
    const auth_header = req.headers.authorization;
    if (!auth_header?.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'Authorization token is required' });
      return;
    }
    const { firstName: first_name, lastName: last_name, username } = req.body;
    if (!first_name || !last_name || !username) {
      res.status(400).json({ success: false, error: 'firstName, lastName, and username are required' });
      return;
    }
    const access_token = auth_header.substring(7);
    const result = await complete_signup(access_token, { first_name, last_name, username });
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.get('/signup/check-username', async (req: Request, res: Response) => {
  try {
    const { username } = req.query;
    if (!username || typeof username !== 'string') {
      res.status(400).json({ success: false, error: 'Username is required' });
      return;
    }
    const result = await check_username(username);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { emailOrUsername: email_or_username, password } = req.body;
    if (!email_or_username || !password) {
      res.status(400).json({ success: false, error: 'Email/username and password are required' });
      return;
    }
    const result = await login({ email_or_username, password });
    res.status(200).json(result);
  } catch (error) {
    res.status(401).json({ success: false, error: (error as Error).message });
  }
});

router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const { emailOrUsername: email_or_username } = req.body;
    if (!email_or_username) {
      res.status(400).json({ success: false, error: 'Email or username is required' });
      return;
    }
    const result = await request_password_reset(email_or_username);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/reset-password/confirm', async (req: Request, res: Response) => {
  try {
    const auth_header = req.headers.authorization;
    if (!auth_header?.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'Authorization token is required' });
      return;
    }
    const { newPassword: new_password } = req.body;
    if (!new_password) {
      res.status(400).json({ success: false, error: 'New password is required' });
      return;
    }
    const access_token = auth_header.substring(7);
    const result = await confirm_password_reset(access_token, new_password);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/logout', async (req: Request, res: Response) => {
  try {
    const auth_header = req.headers.authorization;
    if (!auth_header?.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'Authorization token is required' });
      return;
    }
    const token = auth_header.substring(7);
    const result = await logout(token);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.get('/me', async (req: Request, res: Response) => {
  try {
    const auth_header = req.headers.authorization;
    if (!auth_header?.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'Authorization token is required' });
      return;
    }
    const token = auth_header.substring(7);
    const user = await get_user(token);
    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(401).json({ success: false, error: (error as Error).message });
  }
});

router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const token = req.body.refresh_token as string;
    if (!token) {
      res.status(400).json({ success: false, error: 'Refresh token is required' });
      return;
    }
    const result = await refresh_token(token);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

export default router;
