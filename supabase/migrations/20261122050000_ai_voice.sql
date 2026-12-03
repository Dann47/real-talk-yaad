-- Real Talk Yaad: a natural AI voice for Voice chat (Qwen3-TTS on DeepInfra).
--
-- HOW IT'S CHOSEN: an admin opens the Voice lab (/voice-lab), listens to candidate voices, and taps
-- "Use this voice". The chat function saves the choice here:
--   app_settings > tts_voice   JSON like {"model":"Qwen/Qwen3-TTS","voice":"<voice id or preset>","instruct":"...","label":"..."}
--                              Empty = Voice chat uses the phone's built-in voice (the old behaviour).
--   app_settings > tts_enabled 'true' / 'false': a quick off switch.
-- Each AI reply's audio is saved once in the private voice bucket (<user id>/tts/...) so replays cost nothing.

insert into public.app_settings (key, value, note) values
  ('tts_voice', '', 'The AI voice for Voice chat (set from the Voice lab). Empty = phone voice.'),
  ('tts_enabled', 'true', 'Turn the natural AI voice on or off.')
on conflict (key) do nothing;

alter table public.messages
  add column if not exists tts_path text,
  add column if not exists tts_key text;
