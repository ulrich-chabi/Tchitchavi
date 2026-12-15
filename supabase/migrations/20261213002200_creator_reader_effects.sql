alter table public.works
  add column reader_effect text not null default 'none'
  check (reader_effect in ('none', 'fade', 'slide'));
