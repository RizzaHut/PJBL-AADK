do $$
begin
  if exists (
    select 1
    from public.langkah_tutorial
    where cardinality(url_gambar) > 1
  ) then
    raise exception 'Cannot convert langkah_tutorial.url_gambar: rows contain multiple image paths';
  end if;
end;
$$;

alter table public.langkah_tutorial
  alter column url_gambar drop default;

alter table public.langkah_tutorial
  alter column url_gambar type text
  using url_gambar[1];
