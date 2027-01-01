-- ROYAL GAME player profile photo storage
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('royal-avatars','royal-avatars',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Royal avatar images are public" on storage.objects;
create policy "Royal avatar images are public" on storage.objects for select using (bucket_id='royal-avatars');
drop policy if exists "Players upload own avatar" on storage.objects;
create policy "Players upload own avatar" on storage.objects for insert to authenticated with check (bucket_id='royal-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Players update own avatar" on storage.objects;
create policy "Players update own avatar" on storage.objects for update to authenticated using (bucket_id='royal-avatars' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='royal-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Players delete own avatar" on storage.objects;
create policy "Players delete own avatar" on storage.objects for delete to authenticated using (bucket_id='royal-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
