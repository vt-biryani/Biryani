-- MRK Biryani public QR ordering
-- Run this once in Supabase SQL Editor. Public functions expose only menu data and validated orders.
create or replace function public.get_public_menu()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select coalesce(state -> 'mrk-menu', '[]'::jsonb)
  from public.pos_workspace_state
  where id = 1;
$$;

create or replace function public.submit_qr_order(
  p_table_id text,
  p_items jsonb,
  p_customer_name text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  workspace jsonb;
  menu_data jsonb;
  order_items jsonb := '[]'::jsonb;
  item_request jsonb;
  menu_item jsonb;
  qty integer;
  item_price numeric;
  subtotal numeric := 0;
  tax numeric;
  new_order jsonb;
  order_id text;
begin
  if p_table_id !~ '^T-[0-9]{2}$' then
    raise exception 'TABLE_INVALID';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'ORDER_ITEMS_INVALID';
  end if;
  select state into workspace from public.pos_workspace_state where id = 1 for update;
  if workspace is null then raise exception 'MENU_NOT_READY'; end if;
  menu_data := coalesce(workspace -> 'mrk-menu', '[]'::jsonb);

  for item_request in select value from jsonb_array_elements(p_items)
  loop
    qty := (item_request ->> 'quantity')::integer;
    if qty < 1 or qty > 20 then raise exception 'QUANTITY_INVALID'; end if;
    select value into menu_item
    from jsonb_array_elements(menu_data)
    where (value ->> 'id')::integer = (item_request ->> 'id')::integer
      and coalesce((value ->> 'available')::boolean, false) = true
    limit 1;
    if menu_item is null then raise exception 'ITEM_UNAVAILABLE'; end if;
    item_price := (menu_item ->> 'price')::numeric;
    subtotal := subtotal + item_price * qty;
    order_items := order_items || jsonb_build_array(
      menu_item || jsonb_build_object('quantity', qty)
    );
  end loop;

  tax := round(subtotal * 0.05);
  order_id := 'QR-' || right(extract(epoch from clock_timestamp())::bigint::text, 6);
  new_order := jsonb_build_object(
    'id', order_id,
    'createdAt', now(),
    'customerName', nullif(left(coalesce(p_customer_name, ''), 60), ''),
    'items', order_items,
    'subtotal', subtotal,
    'tax', tax,
    'total', subtotal + tax,
    'type', 'Dine in',
    'table', p_table_id,
    'payment', 'Cash',
    'status', 'Preparing'
  );

  update public.pos_workspace_state
  set state = jsonb_set(
    workspace,
    '{mrk-orders}',
    coalesce(workspace -> 'mrk-orders', '[]'::jsonb) || jsonb_build_array(new_order),
    true
  ),
  updated_by = null,
  updated_at = now()
  where id = 1;

  return new_order;
end;
$$;

revoke all on function public.get_public_menu() from public;
revoke all on function public.submit_qr_order(text, jsonb, text) from public;
grant execute on function public.get_public_menu() to anon, authenticated;
grant execute on function public.submit_qr_order(text, jsonb, text) to anon, authenticated;
