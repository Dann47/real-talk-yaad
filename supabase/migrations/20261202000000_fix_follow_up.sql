-- After a fix: the AI owns its mistake and carries on.
-- A follow-up message points at the correction it answers. That keeps
-- "AI got it wrong → speaker fixed it → AI took the fix" linked in the data,
-- and the unique index stops the same fix getting two follow-ups.

alter table public.messages
  add column if not exists after_correction_id bigint references public.corrections (id) on delete set null;

create unique index if not exists messages_after_correction_idx
  on public.messages (after_correction_id)
  where after_correction_id is not null;
