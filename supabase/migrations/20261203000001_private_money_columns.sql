-- DS-28 privacy pass. Finding: the weddings table let ANY signed-in person read the UPI ID and payee name columns of
-- every published wedding (the row rule lets signed-in people see published rows, and the column grant covered every
-- column). That made all published weddings' UPI IDs listable by anyone who signs in, even where gifts are off.
--
-- Fix: signed-in people get the same columns as guests, and only the family reads UPI IDs and payee names, through a
-- function that checks membership first. The API reads them with its service key, so it is unaffected.

revoke select on public.weddings from authenticated;
grant select (
  id, created_at, updated_at, slug, status, bride_name, groom_name, story, cover_photo_url,
  template_id, color_preset, font_pair, music_url, sections_enabled, languages,
  blessings_enabled, rsvp_deadline, wedding_date, music_enabled, gift_mode
) on public.weddings to authenticated;

create or replace function public.my_gift_sides(p_wedding_id uuid)
returns table (bride_side_upi text, bride_side_payee_name text, groom_side_upi text, groom_side_payee_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select w.bride_side_upi, w.bride_side_payee_name, w.groom_side_upi, w.groom_side_payee_name
  from public.weddings w
  where w.id = p_wedding_id
    and (select private.is_family_member(p_wedding_id));
$$;

revoke execute on function public.my_gift_sides(uuid) from public;
revoke execute on function public.my_gift_sides(uuid) from anon;
grant execute on function public.my_gift_sides(uuid) to authenticated;
