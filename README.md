# Hogaria — App de Servicios para el Hogar (Lima, Perú)

Aplicación multiplataforma (**Web + Android + iOS**) construida con **Expo (React Native + Expo Router)** y **Supabase (PostgreSQL + Auth + RLS)**.

## Configuración rápida (3 pasos)

1. **Crear tablas y políticas de seguridad en Supabase:**
   - Abre tu proyecto en Supabase → **SQL Editor → New query**.
   - Pega y ejecuta todo el contenido de `supabase/schema.sql`.
   - Al final, ejecuta la línea para asignar tu usuario como administrador (reemplazando tu correo):
     ```sql
     insert into public.admins (user_id)
     select id from auth.users where email = 'TU_CORREO_ADMIN@EJEMPLO.COM'
     on conflict do nothing;
     ```

2. **Configurar variables de entorno:**
   - Copia `.env.example` a `.env` y pega tu **Project URL** y **Anon Public Key** de Supabase.

3. **Ejecutar la app:**
   - **Web:** `npm run web`
   - **Móvil (Expo Go):** `npm start`
   - **Build de producción Web:** `npm run build:web`

## Cobertura del Product Backlog
- **HU-01:** Registro de clientes (`/register-client`)
- **HU-02:** Registro/postulación de trabajadores en estado pendiente (`/register-worker`)
- **HU-03 & HU-04:** 5 categorías (*Limpieza, Niñeras, Mascotas, Cocina, Eventos*) y buscador por distrito (`/`)
- **HU-05 & HU-06:** Tarjetas tipo álbum y detalle de perfil con datos reales sin inventar (`/worker/[id]`)
- **HU-07, HU-08 & HU-09:** Solicitud individual, combos de 2+ servicios y salto a WhatsApp prellenado (`/request`)
- **HU-10 & HU-11:** Panel administrativo protegido por Supabase Auth + RLS y exportación CSV UTF-8 BOM para Excel (`/admin`)
- **HU-12:** Verificación honesta, datos sensibles en tabla privada (`worker_private`) y canal de soporte por WhatsApp.
