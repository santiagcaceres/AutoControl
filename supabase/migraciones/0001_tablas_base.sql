-- Tablas base de Autocontrol. Todas llevan el identificador del taller para aislar los datos (RF3, RNF4).
-- Se aplica cuando se cree el proyecto de Supabase.

create table talleres (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  creado_en timestamptz not null default now()
);

-- Cada usuario de Supabase Auth pertenece a un taller con un rol
create table usuarios_taller (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  taller_id uuid not null references talleres (id),
  nombre text not null,
  rol text not null check (rol in ('administrador', 'recepcionista', 'mecanico'))
);

create table clientes (
  id uuid primary key default gen_random_uuid(),
  taller_id uuid not null references talleres (id),
  nombre text not null,
  documento text not null,
  telefono text not null,
  correo text not null,
  direccion text not null default '',
  creado_en timestamptz not null default now(),
  unique (taller_id, documento)
);

create table vehiculos (
  id uuid primary key default gen_random_uuid(),
  taller_id uuid not null references talleres (id),
  cliente_id uuid not null references clientes (id),
  matricula text not null,
  marca text not null,
  modelo text not null,
  anio int not null,
  kilometraje int not null default 0,
  creado_en timestamptz not null default now(),
  unique (taller_id, matricula)
);

create table ordenes_trabajo (
  id uuid primary key default gen_random_uuid(),
  taller_id uuid not null references talleres (id),
  numero int not null,
  vehiculo_id uuid not null references vehiculos (id),
  pedido_cliente text not null,
  estado text not null default 'recibida' check (estado in (
    'agendada', 'recibida', 'pendiente_asignacion', 'asignada',
    'en_proceso', 'en_revision', 'verificada', 'entregada')),
  mecanico_id uuid references auth.users (id),
  verificada_por uuid references auth.users (id),
  creada_en timestamptz not null default now(),
  unique (taller_id, numero),
  -- quien verifica no puede ser el mecánico que hizo el trabajo
  check (verificada_por is null or verificada_por <> mecanico_id)
);

create table lineas_orden (
  id uuid primary key default gen_random_uuid(),
  taller_id uuid not null references talleres (id),
  orden_id uuid not null references ordenes_trabajo (id) on delete cascade,
  tipo text not null check (tipo in ('mano_de_obra', 'repuesto')),
  descripcion text not null,
  horas numeric(6, 2),
  tarifa_hora numeric(12, 2),
  mecanico_id uuid references auth.users (id),
  cantidad numeric(10, 2),
  precio_unitario numeric(12, 2)
);

create table cambios_estado (
  id uuid primary key default gen_random_uuid(),
  taller_id uuid not null references talleres (id),
  orden_id uuid not null references ordenes_trabajo (id) on delete cascade,
  desde text,
  hacia text not null,
  usuario_id uuid not null references auth.users (id),
  comentario text,
  aviso text not null default 'pendiente',
  fecha timestamptz not null default now()
);

-- Taller del usuario que hace la consulta
create function taller_actual() returns uuid
language sql stable security definer set search_path = public as $$
  select taller_id from usuarios_taller where usuario_id = auth.uid()
$$;

-- Reglas de seguridad por fila: cada usuario ve y modifica solo los datos de su taller
alter table talleres enable row level security;
alter table usuarios_taller enable row level security;
alter table clientes enable row level security;
alter table vehiculos enable row level security;
alter table ordenes_trabajo enable row level security;
alter table lineas_orden enable row level security;
alter table cambios_estado enable row level security;

create policy "ver su taller" on talleres for select using (id = taller_actual());
create policy "ver usuarios de su taller" on usuarios_taller for select using (taller_id = taller_actual());
create policy "clientes de su taller" on clientes for all
  using (taller_id = taller_actual()) with check (taller_id = taller_actual());
create policy "vehiculos de su taller" on vehiculos for all
  using (taller_id = taller_actual()) with check (taller_id = taller_actual());
create policy "ordenes de su taller" on ordenes_trabajo for all
  using (taller_id = taller_actual()) with check (taller_id = taller_actual());
create policy "lineas de su taller" on lineas_orden for all
  using (taller_id = taller_actual()) with check (taller_id = taller_actual());
create policy "cambios de su taller" on cambios_estado for all
  using (taller_id = taller_actual()) with check (taller_id = taller_actual());
