# Conectar Supabase (10 minutos)

Mientras no hagas esto, la web funciona en **modo demo**: los pedidos y precios
se guardan solo en el navegador donde probás.

## 1. Crear el proyecto
1. Entrá a https://supabase.com y creá una cuenta (podés usar tu cuenta de GitHub).
2. **New project** → nombre `nativa-botanico`, elegí una contraseña de base de datos
   (guardala, no la vas a necesitar para la web) y región **South America (São Paulo)**.

## 2. Crear las tablas
1. En el menú izquierdo: **SQL Editor → New query**.
2. Abrí el archivo `supabase/schema.sql`, cambiá `TU_EMAIL@ejemplo.com` (al final)
   por tu email, pegá todo y tocá **Run**. Tiene que decir *Success*.

## 3. Crear tu usuario del panel
1. **Authentication → Users → Add user → Create new user**.
2. Poné el **mismo email** del paso anterior y una contraseña. Marcá *Auto Confirm User*.
3. **Authentication → Sign In / Providers**: desactivá **Allow new users to sign up**
   (así nadie más puede crearse una cuenta).

## 4. Pasarle los datos a la web
En **Project Settings → API** copiá:
- **Project URL** (ej. `https://abcdxyz.supabase.co`)
- **anon public** key (es una clave pública, está bien que vaya en la web)

Pegalos en `js/supabase-config.js` (o pasámelos y lo hago yo).

## Listo
- Panel: `tusitio.com/admin` → entrás con tu email y contraseña.
- Para sumar a otra persona: agregá su email en la tabla `admins`
  (Table Editor → admins → Insert row) y creale el usuario en Authentication.
