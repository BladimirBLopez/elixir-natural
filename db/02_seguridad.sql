alter table users add column if not exists must_change_password boolean not null default false;

create table if not exists login_attempts (
  id bigserial primary key,
  email text not null,
  ip text,
  success boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists login_attempts_email_time_idx on login_attempts (email, created_at desc);
