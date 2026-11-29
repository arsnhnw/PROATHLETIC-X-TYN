-- =====================================================================
-- Video background for the Partners section: a banner placement 'partners'
-- (one per brand; video_url + poster image, managed in /admin → Homepage).
-- Re-runnable.
-- =====================================================================
alter table public.banners drop constraint if exists banners_placement_check;
alter table public.banners add constraint banners_placement_check check (placement in ('hero', 'campaign', 'promo', 'story', 'video', 'partners'));
