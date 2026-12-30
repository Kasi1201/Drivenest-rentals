-- DriveNest Rentals - Supabase PostgreSQL schema
-- Run this complete file once in Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- ---------- ENUM TYPES ----------
do $$ begin
  create type public.user_role as enum ('customer','owner');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.vehicle_category as enum ('bike','car','tempo','other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.vehicle_status as enum ('available','unavailable','maintenance');
exception when duplicate_object then null; end $$;

-- ---------- CORE TABLES ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'customer',
  full_name text not null default '',
  phone text,
  upi_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  category public.vehicle_category not null,
  brand text not null,
  model text not null,
  seats integer check (seats is null or seats between 1 and 30),
  fuel text,
  transmission text,
  registration_no text not null,
  location text,
  image_url text,
  price_6h numeric(10,2) not null check (price_6h >= 0),
  price_12h numeric(10,2) not null check (price_12h >= 0),
  price_24h numeric(10,2) not null check (price_24h >= 0),
  delivery_available boolean not null default true,
  status public.vehicle_status not null default 'available',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, registration_no)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_hours integer not null check (duration_hours > 0),
  pickup_address text not null,
  total_amount numeric(10,2) not null check (total_amount >= 0),
  id_proof_type text not null,
  id_proof_path text not null,
  booking_status text not null default 'awaiting_payment'
    check (booking_status in ('awaiting_payment','payment_pending','confirmed','delivered','completed','cancelled')),
  payment_status text not null default 'not_paid'
    check (payment_status in ('not_paid','submitted','confirmed','rejected')),
  payment_reference text,
  payment_proof_path text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at),
  check (customer_id <> owner_id)
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 3000),
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicles_owner on public.vehicles(owner_id);
create index if not exists idx_vehicles_status_category on public.vehicles(status, category);
create index if not exists idx_bookings_customer on public.bookings(customer_id, created_at desc);
create index if not exists idx_bookings_owner on public.bookings(owner_id, created_at desc);
create index if not exists idx_messages_conversation on public.messages(conversation_id, created_at);

-- ---------- UPDATED_AT TRIGGER ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at before update on public.profiles for each row execute function public.touch_updated_at();
drop trigger if exists vehicles_touch_updated_at on public.vehicles;
create trigger vehicles_touch_updated_at before update on public.vehicles for each row execute function public.touch_updated_at();
drop trigger if exists bookings_touch_updated_at on public.bookings;
create trigger bookings_touch_updated_at before update on public.bookings for each row execute function public.touch_updated_at();

-- ---------- AUTH SIGNUP -> PROFILE ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    case when coalesce(new.raw_user_meta_data->>'role','customer') = 'owner' then 'owner'::public.user_role else 'customer'::public.user_role end,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    nullif(new.raw_user_meta_data->>'phone','')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- IMMUTABLE ROLE + SERVER-SIDE BOOKING PRICING ----------
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
as $$
begin
  if new.role <> old.role then
    raise exception 'Account role cannot be changed after signup';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_change on public.profiles;
create trigger profiles_prevent_role_change before update on public.profiles
for each row execute function public.prevent_profile_role_change();

create or replace function public.price_for_hours(p6 numeric, p12 numeric, p24 numeric, p_hours integer)
returns numeric
language plpgsql
immutable
as $$
declare
  full_days integer;
  remainder integer;
  result numeric := 0;
begin
  if p_hours <= 0 then raise exception 'Duration must be positive'; end if;
  if p_hours <= 6 then return p6; end if;
  if p_hours <= 12 then return p12; end if;
  if p_hours <= 24 then return p24; end if;

  full_days := p_hours / 24;
  remainder := p_hours % 24;
  result := full_days * p24;
  if remainder between 1 and 6 then result := result + p6;
  elsif remainder between 7 and 12 then result := result + p12;
  elsif remainder > 12 then result := result + p24;
  end if;
  return result;
end;
$$;

create or replace function public.prepare_booking()
returns trigger
language plpgsql
as $$
declare
  v public.vehicles%rowtype;
  c_role public.user_role;
  o_role public.user_role;
begin
  select * into v from public.vehicles where id = new.vehicle_id;
  if not found then raise exception 'Vehicle not found'; end if;
  if v.status <> 'available' then raise exception 'Vehicle is not currently available'; end if;

  -- Never trust owner ID, total amount or end time sent by the browser.
  new.owner_id := v.owner_id;
  new.total_amount := public.price_for_hours(v.price_6h, v.price_12h, v.price_24h, new.duration_hours);
  new.end_at := new.start_at + make_interval(hours => new.duration_hours);

  select role into c_role from public.profiles where id = new.customer_id;
  select role into o_role from public.profiles where id = new.owner_id;
  if c_role <> 'customer' or o_role <> 'owner' then
    raise exception 'Invalid customer/owner roles';
  end if;
  if new.customer_id = new.owner_id then raise exception 'Owner cannot rent own vehicle'; end if;
  return new;
end;
$$;

drop trigger if exists bookings_validate_parties on public.bookings;
drop trigger if exists bookings_prepare on public.bookings;
create trigger bookings_prepare before insert on public.bookings
for each row execute function public.prepare_booking();

-- ---------- SECURE RPCs FOR STATE CHANGES ----------
-- Customers can submit proof, but cannot mark their own payment as confirmed.
create or replace function public.submit_payment_proof(p_booking_id uuid, p_reference text, p_proof_path text)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if not exists(select 1 from public.bookings where id=p_booking_id and customer_id=auth.uid()) then
    raise exception 'Not authorized for this booking';
  end if;
  update public.bookings
  set payment_reference=p_reference,
      payment_proof_path=p_proof_path,
      payment_status='submitted',
      booking_status='payment_pending'
  where id=p_booking_id;
end;
$$;

-- Owner-only controlled state transitions.
create or replace function public.owner_booking_action(p_booking_id uuid, p_action text)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  current_booking public.bookings%rowtype;
begin
  select * into current_booking from public.bookings where id=p_booking_id and owner_id=auth.uid();
  if not found then raise exception 'Not authorized for this booking'; end if;

  if p_action='confirm_payment' then
    if current_booking.payment_status <> 'submitted' then raise exception 'Payment proof has not been submitted'; end if;
    update public.bookings set payment_status='confirmed', booking_status='confirmed' where id=p_booking_id;
  elsif p_action='mark_delivered' then
    if current_booking.booking_status <> 'confirmed' then raise exception 'Booking must be confirmed first'; end if;
    update public.bookings set booking_status='delivered' where id=p_booking_id;
  elsif p_action='complete' then
    if current_booking.booking_status <> 'delivered' then raise exception 'Vehicle must be marked delivered first'; end if;
    update public.bookings set booking_status='completed' where id=p_booking_id;
  else
    raise exception 'Unsupported owner action';
  end if;
end;
$$;

grant execute on function public.submit_payment_proof(uuid,text,text) to authenticated;
grant execute on function public.owner_booking_action(uuid,text) to authenticated;

-- ---------- ROW LEVEL SECURITY ----------
alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.bookings enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Profiles
drop policy if exists "profiles_self_select" on public.profiles;
create policy "profiles_self_select" on public.profiles for select to authenticated
using (id = auth.uid());

drop policy if exists "customer_can_read_booked_owner" on public.profiles;
create policy "customer_can_read_booked_owner" on public.profiles for select to authenticated
using (
  role='owner' and exists(
    select 1 from public.bookings b
    where b.owner_id=profiles.id and b.customer_id=auth.uid()
  )
);

drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles for update to authenticated
using (id=auth.uid()) with check (id=auth.uid());

-- Vehicles
drop policy if exists "authenticated_read_available_vehicles" on public.vehicles;
create policy "authenticated_read_available_vehicles" on public.vehicles for select to authenticated
using (status='available' or owner_id=auth.uid());

drop policy if exists "owner_insert_vehicle" on public.vehicles;
create policy "owner_insert_vehicle" on public.vehicles for insert to authenticated
with check (
  owner_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='owner')
);

drop policy if exists "owner_update_vehicle" on public.vehicles;
create policy "owner_update_vehicle" on public.vehicles for update to authenticated
using (owner_id=auth.uid()) with check (owner_id=auth.uid());

drop policy if exists "owner_delete_vehicle" on public.vehicles;
create policy "owner_delete_vehicle" on public.vehicles for delete to authenticated
using (owner_id=auth.uid());

-- Bookings
drop policy if exists "booking_participants_select" on public.bookings;
create policy "booking_participants_select" on public.bookings for select to authenticated
using (customer_id=auth.uid() or owner_id=auth.uid());

drop policy if exists "customer_insert_booking" on public.bookings;
create policy "customer_insert_booking" on public.bookings for insert to authenticated
with check (
  customer_id=auth.uid()
  and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='customer')
);

-- Deliberately NO direct UPDATE policy on bookings.
-- State changes use submit_payment_proof() and owner_booking_action() RPCs.

-- Conversations
drop policy if exists "conversation_participants_select" on public.conversations;
create policy "conversation_participants_select" on public.conversations for select to authenticated
using (exists(select 1 from public.bookings b where b.id=conversations.booking_id and (b.customer_id=auth.uid() or b.owner_id=auth.uid())));

drop policy if exists "conversation_participants_insert" on public.conversations;
create policy "conversation_participants_insert" on public.conversations for insert to authenticated
with check (exists(select 1 from public.bookings b where b.id=booking_id and (b.customer_id=auth.uid() or b.owner_id=auth.uid())));

-- Messages
drop policy if exists "message_participants_select" on public.messages;
create policy "message_participants_select" on public.messages for select to authenticated
using (exists(
  select 1 from public.conversations c join public.bookings b on b.id=c.booking_id
  where c.id=messages.conversation_id and (b.customer_id=auth.uid() or b.owner_id=auth.uid())
));

drop policy if exists "message_participants_insert" on public.messages;
create policy "message_participants_insert" on public.messages for insert to authenticated
with check (
  sender_id=auth.uid() and exists(
    select 1 from public.conversations c join public.bookings b on b.id=c.booking_id
    where c.id=conversation_id and (b.customer_id=auth.uid() or b.owner_id=auth.uid())
  )
);

-- ---------- STORAGE BUCKETS ----------
insert into storage.buckets (id,name,public) values ('vehicle-images','vehicle-images',true) on conflict (id) do update set public=true;
insert into storage.buckets (id,name,public) values ('id-proofs','id-proofs',false) on conflict (id) do update set public=false;
insert into storage.buckets (id,name,public) values ('payment-proofs','payment-proofs',false) on conflict (id) do update set public=false;

-- Vehicle images: anyone can read; only owner can manage files inside uid/...
drop policy if exists "vehicle_images_public_read" on storage.objects;
create policy "vehicle_images_public_read" on storage.objects for select using (bucket_id='vehicle-images');
drop policy if exists "owner_upload_vehicle_image" on storage.objects;
create policy "owner_upload_vehicle_image" on storage.objects for insert to authenticated
with check (bucket_id='vehicle-images' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "owner_update_vehicle_image" on storage.objects;
create policy "owner_update_vehicle_image" on storage.objects for update to authenticated
using (bucket_id='vehicle-images' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "owner_delete_vehicle_image" on storage.objects;
create policy "owner_delete_vehicle_image" on storage.objects for delete to authenticated
using (bucket_id='vehicle-images' and (storage.foldername(name))[1]=auth.uid()::text);

-- ID proofs: customer uploads/reads own folder. Booking owner can read the exact linked file.
drop policy if exists "customer_upload_id_proof" on storage.objects;
create policy "customer_upload_id_proof" on storage.objects for insert to authenticated
with check (bucket_id='id-proofs' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "id_proof_authorized_read" on storage.objects;
create policy "id_proof_authorized_read" on storage.objects for select to authenticated
using (
  bucket_id='id-proofs' and (
    (storage.foldername(name))[1]=auth.uid()::text
    or exists(select 1 from public.bookings b where b.id_proof_path=name and b.owner_id=auth.uid())
  )
);

-- Payment proofs: customer uploads/reads own folder. Booking owner can read the linked proof.
drop policy if exists "customer_upload_payment_proof" on storage.objects;
create policy "customer_upload_payment_proof" on storage.objects for insert to authenticated
with check (bucket_id='payment-proofs' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "payment_proof_authorized_read" on storage.objects;
create policy "payment_proof_authorized_read" on storage.objects for select to authenticated
using (
  bucket_id='payment-proofs' and (
    (storage.foldername(name))[1]=auth.uid()::text
    or exists(select 1 from public.bookings b where b.payment_proof_path=name and b.owner_id=auth.uid())
  )
);

-- ---------- TABLE PRIVILEGES ----------
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.vehicles to authenticated;
grant select, insert on public.bookings to authenticated;
grant select, insert on public.conversations to authenticated;
grant select, insert on public.messages to authenticated;

-- ---------- REALTIME ----------
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;

-- End of schema.
