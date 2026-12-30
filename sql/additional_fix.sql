-- DriveNest Rentals - Additional Database Fixes SQL
-- Run this complete script in Supabase SQL Editor AFTER schema.sql.

-- 1. Allow Vehicle Owners to view profile details (full_name, phone) of customers who have booked their vehicles
drop policy if exists "owner_can_read_booked_customer" on public.profiles;
create policy "owner_can_read_booked_customer" on public.profiles for select to authenticated
using (
  role = 'customer' and exists(
    select 1 from public.bookings b
    where b.customer_id = profiles.id and b.owner_id = auth.uid()
  )
);

-- 2. Allow Customers to view vehicle details for vehicles they have booked, even if vehicle status is updated
drop policy if exists "customer_can_read_booked_vehicle" on public.vehicles;
create policy "customer_can_read_booked_vehicle" on public.vehicles for select to authenticated
using (
  exists(
    select 1 from public.bookings b
    where b.vehicle_id = vehicles.id and b.customer_id = auth.uid()
  )
);

-- 3. Ensure messages table is enabled for Supabase Realtime publication
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then null; end $$;

-- 4. Ensure bucket permissions for ID proofs and payment proofs are permissive for booking participants
drop policy if exists "id_proof_authorized_read" on storage.objects;
create policy "id_proof_authorized_read" on storage.objects for select to authenticated
using (
  bucket_id = 'id-proofs' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists(select 1 from public.bookings b where b.id_proof_path = name and (b.owner_id = auth.uid() or b.customer_id = auth.uid()))
  )
);

drop policy if exists "payment_proof_authorized_read" on storage.objects;
create policy "payment_proof_authorized_read" on storage.objects for select to authenticated
using (
  bucket_id = 'payment-proofs' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists(select 1 from public.bookings b where b.payment_proof_path = name and (b.owner_id = auth.uid() or b.customer_id = auth.uid()))
  )
);
