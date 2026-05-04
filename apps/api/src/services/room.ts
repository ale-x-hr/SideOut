import { create_supabase_client } from '../engines/supabase';
import { check_is_admin } from './organization';

// format: 3 letters + 3 digits, e.g. ABC123
function generate_room_code(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const digits = '0123456789';
  let code = '';
  for (let i = 0; i < 3; i++) code += letters.charAt(Math.floor(Math.random() * letters.length));
  for (let i = 0; i < 3; i++) code += digits.charAt(Math.floor(Math.random() * digits.length));
  return code;
}

export async function create_room() {
  const supabase = create_supabase_client();
  const code = generate_room_code();

  const { data, error } = await supabase
    .from('rooms')
    .insert({ room_code: code, status: 'draft' })
    .select('id, room_code, created_at, status, reg_start')
    .single();

  if (error) throw new Error(error.message);

  return {
    success: true,
    room: {
      id: data.id,
      code: data.room_code,
      created_at: data.created_at,
      status: data.status,
      reg_start: data.reg_start,
    },
  };
}

// only org admins can create rooms — checked before inserting
export async function create_room_for_org(org_code: string, user_id: string, title?: string) {
  const supabase = create_supabase_client();

  if (!(await check_is_admin(org_code, user_id)))
    throw new Error('Only organization admins can create rooms');

  const code = generate_room_code();

  const { data, error } = await supabase
    .from('rooms')
    .insert({ room_code: code, org_code, status: 'draft', title: title ?? null })
    .select('id, room_code, created_at, status, reg_start, title')
    .single();

  if (error) throw new Error(error.message);

  // add the creator as a room member right away
  await supabase.from('room_members').insert({ room_id: data.id, user_id });

  return {
    success: true,
    room: {
      id: data.id,
      code: data.room_code,
      title: data.title,
      created_at: data.created_at,
      status: data.status,
      reg_start: data.reg_start,
    },
  };
}

// status, title, reg_start can all be updated — only org admins
export async function update_room(
  room_code: string,
  user_id: string,
  updates: { status?: string; title?: string; reg_start?: string | null },
) {
  const supabase = create_supabase_client();

  const { data: room, error: room_error } = await supabase
    .from('rooms')
    .select('id, org_code, room_code, status, title, created_at, reg_start')
    .eq('room_code', room_code)
    .maybeSingle();

  if (room_error) throw new Error(room_error.message);
  if (!room) throw new Error('Room not found');
  if (!room.org_code) throw new Error('This room does not belong to an organization');

  if (!(await check_is_admin(room.org_code, user_id)))
    throw new Error('Only organization admins can update rooms');

  const { data, error } = await supabase
    .from('rooms')
    .update(updates)
    .eq('id', room.id)
    .select('id, room_code, status, title, created_at, reg_start')
    .single();

  if (error) throw new Error(error.message);

  return {
    success: true,
    room: {
      id: data.id,
      code: data.room_code,
      title: data.title,
      created_at: data.created_at,
      status: data.status,
      reg_start: data.reg_start,
    },
  };
}

export async function get_room(room_code: string) {
  const supabase = create_supabase_client();

  const { data, error } = await supabase
    .from('rooms')
    .select('id, room_code, created_at, status, reg_start, title, org_code')
    .eq('room_code', room_code)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return { success: true, room: null };

  return {
    success: true,
    room: {
      id: data.id,
      code: data.room_code,
      title: data.title,
      org_code: data.org_code,
      created_at: data.created_at,
      status: data.status,
      reg_start: data.reg_start,
    },
  };
}

export async function join_room(room_code: string, user_id: string) {
  const supabase = create_supabase_client();

  const { data: room, error: room_error } = await supabase
    .from('rooms')
    .select('id, room_code, created_at, status, reg_start, title, org_code')
    .eq('room_code', room_code)
    .maybeSingle();

  if (room_error) throw new Error(room_error.message);
  if (!room) throw new Error('Room not found');

  // rooms without an org have no admin concept
  const is_admin = room.org_code
    ? await check_is_admin(room.org_code, user_id)
    : false;

  const { data: existing } = await supabase
    .from('room_members')
    .select('user_id')
    .eq('room_id', room.id)
    .eq('user_id', user_id)
    .maybeSingle();

  let is_member = !!existing;

  if (!is_member) {
    // admins can still enter a closed/draft room, regular users can't
    if (room.status !== 'open' && !is_admin) {
      return {
        success: true,
        room: {
          id: room.id,
          code: room.room_code,
          title: room.title,
          org_code: room.org_code,
          created_at: room.created_at,
          status: room.status,
          reg_start: room.reg_start,
        },
        is_member: false,
        is_admin,
      };
    }

    const { error: member_error } = await supabase
      .from('room_members')
      .insert({ room_id: room.id, user_id });
    if (member_error) throw new Error(member_error.message);
    is_member = true;
  }

  return {
    success: true,
    room: {
      id: room.id,
      code: room.room_code,
      title: room.title,
      org_code: room.org_code,
      created_at: room.created_at,
      status: room.status,
      reg_start: room.reg_start,
    },
    is_member,
    is_admin,
  };
}

export async function leave_room(room_code: string, user_id: string) {
  const supabase = create_supabase_client();

  const { data: room, error: room_error } = await supabase
    .from('rooms')
    .select('id')
    .eq('room_code', room_code)
    .maybeSingle();

  if (room_error) throw new Error(room_error.message);
  if (!room) throw new Error('Room not found');

  const { error } = await supabase
    .from('room_members')
    .delete()
    .eq('room_id', room.id)
    .eq('user_id', user_id);

  if (error) throw new Error(error.message);

  return { success: true };
}

export async function get_user_rooms_for_org(user_id: string, org_code: string) {
  const supabase = create_supabase_client();

  const { data, error } = await supabase
    .from('rooms')
    .select('id, room_code, created_at, title, status, room_members!inner(user_id, joined_at)')
    .eq('org_code', org_code)
    .eq('room_members.user_id', user_id);

  if (error) throw new Error(error.message);

  const rooms = (data ?? []).map((r: any) => ({
    id: r.id,
    code: r.room_code,
    title: r.title,
    status: r.status,
    created_at: r.created_at,
    joined_at: r.room_members[0]?.joined_at,
  }));

  return { success: true, rooms };
}

// admin view — skips membership filter so all rooms show up
export async function get_org_rooms(org_code: string) {
  const supabase = create_supabase_client();

  const { data, error } = await supabase
    .from('rooms')
    .select('id, room_code, created_at, title, status, reg_start')
    .eq('org_code', org_code)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  const rooms = (data ?? []).map((r: any) => ({
    id: r.id,
    code: r.room_code,
    title: r.title,
    status: r.status,
    created_at: r.created_at,
    reg_start: r.reg_start,
  }));

  return { success: true, rooms };
}

export async function get_user_rooms(user_id: string) {
  const supabase = create_supabase_client();

  const { data, error } = await supabase
    .from('room_members')
    .select('joined_at, rooms(id, room_code, created_at)')
    .eq('user_id', user_id)
    .order('joined_at', { ascending: false });

  if (error) throw new Error(error.message);

  const rooms = (data ?? []).map((m: any) => ({
    id: m.rooms.id,
    code: m.rooms.room_code,
    created_at: m.rooms.created_at,
    joined_at: m.joined_at,
  }));

  return { success: true, rooms };
}
