import { create_supabase_client } from '../engines/supabase';

export async function get_room_teams(room_code: string, user_id: string) {
  const supabase = create_supabase_client();

  // need the room id to query teams
  const { data: room, error: room_error } = await supabase
    .from('rooms')
    .select('id')
    .eq('room_code', room_code)
    .maybeSingle();

  if (room_error) throw new Error(room_error.message);
  if (!room) throw new Error('Room not found');

  // event_id is the fk that links teams to rooms
  const { data, error } = await supabase
    .from('teams')
    .select('id, team_name, invite_only, is_ready, created_at, team_members(member_id)')
    .eq('event_id', room.id);

  if (error) throw new Error(error.message);

  const teams = (data ?? []).map((t: any) => ({
    id: t.id,
    team_name: t.team_name,
    invite_only: t.invite_only ?? false,
    is_ready: t.is_ready ?? false,
    created_at: t.created_at,
    member_count: t.team_members.length,
    is_member: t.team_members.some((m: any) => m.member_id === user_id),
  }));

  return { success: true, teams };
}

export async function create_team(
  room_code: string,
  user_id: string,
  team_name: string,
  invite_only: boolean,
) {
  const supabase = create_supabase_client();

  const { data: room, error: room_error } = await supabase
    .from('rooms')
    .select('id, status')
    .eq('room_code', room_code)
    .maybeSingle();

  if (room_error) throw new Error(room_error.message);
  if (!room) throw new Error('Room not found');
  if (room.status !== 'open') throw new Error('Teams can only be created while the room is open');

  const { data: team, error: team_error } = await supabase
    .from('teams')
    .insert({ event_id: room.id, team_name, invite_only, is_ready: false })
    .select('id, team_name, invite_only, is_ready, created_at')
    .single();

  if (team_error) throw new Error(team_error.message);

  // link the team to the room and add the creator as a member at the same time
  const [{ error: rt_error }, { error: tm_error }] = await Promise.all([
    supabase.from('room_teams').insert({ room_id: room.id, team_id: team.id }),
    supabase.from('team_members').insert({ team_id: team.id, member_id: user_id }),
  ]);

  if (rt_error) throw new Error(rt_error.message);
  if (tm_error) throw new Error(tm_error.message);

  return { success: true, team: { ...team, member_count: 1, is_member: true } };
}

export async function get_team(team_id: number, user_id: string) {
  const supabase = create_supabase_client();

  const { data: team, error: team_error } = await supabase
    .from('teams')
    .select('id, team_name, invite_only, is_ready, created_at, team_members(member_id, members(first_name, last_name, user_name))')
    .eq('id', team_id)
    .maybeSingle();

  if (team_error) throw new Error(team_error.message);
  if (!team) throw new Error('Team not found');

  const members = (team.team_members as any[]).map((tm: any) => ({
    user_name: tm.members.user_name,
    first_name: tm.members.first_name,
    last_name: tm.members.last_name,
    is_self: tm.member_id === user_id,
  }));

  return {
    success: true,
    team: {
      id: team.id,
      team_name: team.team_name,
      invite_only: team.invite_only ?? false,
      is_ready: team.is_ready ?? false,
      created_at: team.created_at,
      member_count: members.length,
      is_member: members.some((m) => m.is_self),
      members,
    },
  };
}

export async function leave_team(team_id: number, user_id: string) {
  const supabase = create_supabase_client();

  const { error } = await supabase
    .from('team_members')
    .delete()
    .eq('team_id', team_id)
    .eq('member_id', user_id);

  if (error) throw new Error(error.message);

  // return updated count so the client can update without a refetch
  const { count } = await supabase
    .from('team_members')
    .select('*', { count: 'exact', head: true })
    .eq('team_id', team_id);

  return { success: true, member_count: count ?? 0 };
}

export async function join_team(team_id: number, user_id: string) {
  const supabase = create_supabase_client();

  // pull in the room status via the rooms relation on event_id
  const { data: team, error: team_error } = await supabase
    .from('teams')
    .select('id, invite_only, event_id, rooms!event_id(id, status)')
    .eq('id', team_id)
    .maybeSingle();

  if (team_error) throw new Error(team_error.message);
  if (!team) throw new Error('Team not found');

  const room = team.rooms as any;
  if (room?.status !== 'open') throw new Error('Teams can only be joined while the room is open');
  if (team.invite_only) throw new Error('This team is invite only');

  // must be in the room to join a team in it
  const { data: room_membership } = await supabase
    .from('room_members')
    .select('user_id')
    .eq('room_id', room.id)
    .eq('user_id', user_id)
    .maybeSingle();

  if (!room_membership) throw new Error('You must be a member of the room to join its teams');

  const { error } = await supabase
    .from('team_members')
    .upsert({ team_id, member_id: user_id }, { onConflict: 'team_id,member_id' });

  if (error) throw new Error(error.message);

  const { count } = await supabase
    .from('team_members')
    .select('*', { count: 'exact', head: true })
    .eq('team_id', team_id);

  return { success: true, member_count: count ?? 0 };
}
