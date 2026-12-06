-- Gifts are optional and off until the host turns them on in Gift settings, so creating an invitation never involves
-- money. Only the default for new invitations changes; every existing invitation keeps the setting it has.
alter table public.weddings alter column gift_mode set default 'off';
