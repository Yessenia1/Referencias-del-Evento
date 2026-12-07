# Referencias del Evento

Galería web minimalista para organizar referencias de fotos y videos (enlaces de Instagram, TikTok, YouTube, Pinterest o archivos propios) con categorías, filtro de transiciones, estado de recreación y sincronización entre dispositivos mediante Supabase.

## 1. Configurar Supabase

1. Crea un proyecto en [Supabase](https://supabase.com/).
2. Abre **SQL Editor** y ejecuta el contenido completo de [`supabase/schema.sql`](./supabase/schema.sql).
   Esto crea:
   - La tabla `public.referencias` con RLS activado por usuario (`auth.uid() = user_id`).
   - El bucket privado `medios` (límite de 50 MB) con políticas RLS para que cada usuario solo acceda a su carpeta `{user_id}/...`.
   - Publicación en Realtime para sincronización automática entre dispositivos.
3. En **Authentication → URL Configuration**, añade la URL donde correrá la app (por ejemplo `http://localhost:5173` en desarrollo y tu dominio en producción) a **Redirect URLs** para que funcione el *Magic Link*.

## 2. Variables de entorno

Copia `.env.example` a `.env` y completa tus credenciales:

```bash
cp .env.example .env
```

```env
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_ANON_KEY=tu-anon-key-aqui
```

## 3. Ejecutar en local

```bash
npm install
npm run dev
```

Para generar la build de producción:

```bash
npm run build
```
"# Referencias-del-Evento" 
