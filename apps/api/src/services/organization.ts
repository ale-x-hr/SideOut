import { create_supabase_client } from '../engines/supabase';

// shared lookup used by most functions here
async function get_org_by_code(org_code: string) {
  const supabase = create_supabase_client();
  const { data, error } = await supabase
    .from('organizations')
    .select('id, org_name, org_code, creator_id, invite_only')
    .eq('org_code', org_code)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Organization not found');
  return data;
}

export async function check_is_admin(org_code: string, user_id: string): Promise<boolean> {
  const supabase = create_supabase_client();

  // silently return false if the org doesn't exist
  const org = await get_org_by_code(org_code).catch(() => null);
  if (!org) return false;

  const { data } = await supabase
    .from('member_organizations')
    .select('is_admin')
    .eq('org_id', org.id)
    .eq('member_id', user_id)
    .maybeSingle();

  return data?.is_admin === true;
}

export async function create_organization(
  org_name: string,
  org_code: string,
  creator_id: string,
) {
  const supabase = create_supabase_client();

  const { data: org, error: org_error } = await supabase
    .from('organizations')
    .insert({ org_name, org_code, creator_id })
    .select('id, org_name, org_code')
    .single();

  if (org_error) throw new Error(org_error.message);

  // creator gets admin automatically
  const { error: member_error } = await supabase
    .from('member_organizations')
    .insert({ org_id: org.id, member_id: creator_id, is_admin: true });

  if (member_error) throw new Error(member_error.message);

  return { success: true, organization: { ...org, is_admin: true } };
}

export async function check_org_data(org_name: string, org_code: string): Promise<boolean> {
  const supabase = create_supabase_client();
  const { data, error } = await supabase
    .from('organizations')
    .select()
    .eq('org_name', org_name)
    .eq('org_code', org_code);
  if (error) throw new Error(error.message);
  return data.length > 0;
}

export async function join_organization(org_code: string, user_id: string) {
  const supabase = create_supabase_client();
  const org = await get_org_by_code(org_code);

  if (org.invite_only) throw new Error('This organization is invite only');

  // ignoreDuplicates so we never accidentally wipe someone's is_admin flag
  const { error } = await supabase
    .from('member_organizations')
    .upsert(
      { org_id: org.id, member_id: user_id, is_admin: false },
      { onConflict: 'org_id,member_id', ignoreDuplicates: true },
    );

  if (error) throw new Error(error.message);

  return { id: org.id, org_name: org.org_name, org_code: org.org_code };
}

export async function get_user_organizations(user_id: string) {
  const supabase = create_supabase_client();

  const { data, error } = await supabase
    .from('member_organizations')
    .select('is_admin, organizations(id, org_name, org_code, created_at)')
    .eq('member_id', user_id);

  if (error) throw new Error(error.message);

  const organizations = (data ?? [])
    .filter((row: any) => row.organizations)
    .map((row: any) => ({ ...row.organizations, is_admin: row.is_admin === true }));

  return { success: true, organizations };
}

export async function get_organization(
  org_id?: string,
  org_name?: string,
  org_code?: string,
) {
  const supabase = create_supabase_client();
  let query = supabase.from('organizations').select();
  if (org_id)        query = query.eq('id', org_id);
  else if (org_name) query = query.eq('org_name', org_name);
  else if (org_code) query = query.eq('org_code', org_code);
  else throw new Error('At least one of org_id, org_name, or org_code must be provided');

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return { success: true, organization: data[0] };
}

export async function get_org_members(org_code: string, requester_id: string) {
  const supabase = create_supabase_client();
  const org = await get_org_by_code(org_code);

  const { data, error } = await supabase
    .from('member_organizations')
    .select('is_admin, joined_at, members(id, first_name, last_name, user_name)')
    .eq('org_id', org.id)
    .order('joined_at', { ascending: true });

  if (error) throw new Error(error.message);

  const members = (data ?? [])
    .filter((row: any) => row.members)
    .map((row: any) => ({
      id: row.members.id,
      first_name: row.members.first_name,
      last_name: row.members.last_name,
      user_name: row.members.user_name,
      is_admin: row.is_admin === true,
      is_creator: row.members.id === org.creator_id,
      is_self: row.members.id === requester_id,
      joined_at: row.joined_at,
    }));

  return { success: true, members };
}

export async function set_member_admin(
  org_code: string,
  actor_id: string,
  target_id: string,
  is_admin: boolean,
) {
  const supabase = create_supabase_client();
  const org = await get_org_by_code(org_code);

  if (!(await check_is_admin(org_code, actor_id)))
    throw new Error('Only admins can manage member roles');
  if (actor_id === target_id)
    throw new Error('You cannot change your own admin status');
  if (org.creator_id === target_id)
    throw new Error("Cannot change the organization creator's admin status");

  const { error } = await supabase
    .from('member_organizations')
    .update({ is_admin })
    .eq('org_id', org.id)
    .eq('member_id', target_id);

  if (error) throw new Error(error.message);
  return { success: true };
}

export async function kick_member(
  org_code: string,
  actor_id: string,
  target_id: string,
) {
  const supabase = create_supabase_client();
  const org = await get_org_by_code(org_code);

  if (!(await check_is_admin(org_code, actor_id)))
    throw new Error('Only admins can remove members');
  if (actor_id === target_id)
    throw new Error('You cannot remove yourself from the organization');
  if (org.creator_id === target_id)
    throw new Error('Cannot remove the organization creator');
  // have to demote first, otherwise admin could accidentally lock themselves out
  if (await check_is_admin(org_code, target_id))
    throw new Error('Cannot remove an admin — remove their admin status first');

  const { error } = await supabase
    .from('member_organizations')
    .delete()
    .eq('org_id', org.id)
    .eq('member_id', target_id);

  if (error) throw new Error(error.message);
  return { success: true };
}
