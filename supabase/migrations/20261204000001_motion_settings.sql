-- Motion settings of an invitation (opening animation, background effect, intensity). A template declares in its manifest
-- which openings and effects it supports; these columns hold the host's choice. 'default' means the template's own default.
-- Guests read them to draw the invitation, so they join the columns anon and signed-in people may read (UPI columns stay out).

alter table public.weddings
  add column opening_enabled boolean not null default true,
  add column opening_style text not null default 'default' check (opening_style ~ '^[a-z0-9-]{1,40}$'),
  add column bg_effect text not null default 'default' check (bg_effect ~ '^[a-z0-9-]{1,40}$'),
  add column motion_intensity text not null default 'full' check (motion_intensity in ('soft', 'full'));

grant select (opening_enabled, opening_style, bg_effect, motion_intensity) on public.weddings to anon, authenticated;
