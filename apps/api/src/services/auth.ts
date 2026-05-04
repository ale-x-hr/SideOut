import { create_supabase_client } from '../engines/supabase';
import { AuthResponse, CompleteSignupProfile, LoginData, UserResponse } from '../types/auth.types';

export async function initiate_signup(email: string, password: string) {
  const supabase = create_supabase_client();

  const { error } = await supabase.auth.signUp({ email, password });

  if (error) throw new Error(error.message);

  return { success: true, message: 'Verification email sent' };
}

export async function complete_signup(
  access_token: string,
  profile: CompleteSignupProfile
) {
  const supabase = create_supabase_client();

  // need a user-scoped client to validate the token from the magic link
  const user_client = create_supabase_client(access_token);
  const { data: { user }, error: user_error } = await user_client.auth.getUser();
  if (user_error || !user) throw new Error('Invalid session');

  // check before inserting so we get a clean error message
  const { data: existing } = await supabase
    .from('members')
    .select('id')
    .eq('user_name', profile.username)
    .maybeSingle();

  if (existing) throw new Error('Username is already taken');

  const { error } = await supabase.from('members').insert({
    id: user.id,
    email: user.email,
    is_host: false,
    first_name: profile.first_name,
    last_name: profile.last_name,
    user_name: profile.username,
  });

  if (error) throw new Error(error.message);

  return { success: true, message: 'Account created' };
}

export async function check_username(username: string) {
  const supabase = create_supabase_client();

  const { data } = await supabase
    .from('members')
    .select('id')
    .eq('user_name', username)
    .maybeSingle();

  return { success: true, available: !data };
}

export async function login(data: LoginData): Promise<AuthResponse> {
  const supabase = create_supabase_client();

  let email = data.email_or_username;

  // they might have typed their username instead of email, look it up
  if (!email.includes('@')) {
    const { data: account } = await supabase
      .from('members')
      .select('email')
      .eq('user_name', email)
      .maybeSingle();

    if (!account) throw new Error('No account found with that username');
    email = account.email;
  }

  const { data: auth_data, error } = await supabase.auth.signInWithPassword({
    email,
    password: data.password,
  });

  if (error) throw new Error(error.message);

  return { success: true, session: auth_data.session };
}

export async function request_password_reset(email_or_username: string) {
  const supabase = create_supabase_client();

  let email = email_or_username;

  if (!email.includes('@')) {
    const { data: account } = await supabase
      .from('members')
      .select('email')
      .eq('user_name', email)
      .maybeSingle();

    // same response whether we found the account or not — don't leak info
    if (!account) return { success: true, message: 'Password reset email sent' };
    email = account.email;
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email);

  if (error) throw new Error(error.message);

  return { success: true, message: 'Password reset email sent' };
}

export async function confirm_password_reset(access_token: string, new_password: string) {
  // token comes from the recovery link in the email
  const supabase = create_supabase_client(access_token);

  const { error } = await supabase.auth.updateUser({ password: new_password });

  if (error) throw new Error(error.message);

  return { success: true, message: 'Password updated' };
}

export async function logout(access_token: string) {
  const supabase = create_supabase_client(access_token);

  const { error } = await supabase.auth.signOut();

  if (error) throw new Error(error.message);

  return { success: true, message: 'Logged out successfully' };
}

export async function get_user(access_token: string): Promise<UserResponse | null> {
  const supabase = create_supabase_client(access_token);

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error) throw new Error(error.message);

  return user;
}

export async function refresh_token(refresh_token: string): Promise<AuthResponse> {
  const supabase = create_supabase_client();

  const { data, error } = await supabase.auth.refreshSession({ refresh_token });

  if (error) throw new Error(error.message);

  return { success: true, session: data.session };
}
