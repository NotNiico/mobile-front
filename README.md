# Optimeet — Mobile Front (App de Empleados)

App mobile construida con **React Native + Expo** para los **empleados** (y empleados externos por ahora) de las organizaciones de Optimeet. Desde el celular reservan espacios y recursos, siguen el estado de sus reservas y hacen check-in. La gestión administrativa se hace en el [panel web](../admin-front).

---

## Descripción del proyecto

Aplicación móvil (iOS / Android, también web vía Expo) que consume la [API de Optimeet](../backend). Orientada al rol **`Empleado`** / **`EmpleadoExterno`**:

- Login, recuperación y cambio forzado de contraseña.
- Listado y detalle de espacios con su disponibilidad.
- Creación de reservas de espacios y recursos.
- Listado y detalle de "Mis reservas" con filtros por estado.
- Check-in: el empleado confirma su asistencia desde la app (ventana: desde 15 min antes del inicio hasta el fin).

**Lo que la mobile NO hace:** aprobar/rechazar reservas, gestionar usuarios/espacios/recursos ni ver datos de otros empleados u organizaciones (eso es del panel web).

---

## Arquitectura técnica resumida

```
src/
├── api/             # Cliente axios y módulos por dominio (auth, spaces, resources, reservations, checkins)
│   └── client.ts    # Instancia axios + interceptores (JWT + refresh automático en 401)
├── navigation/      # React Navigation: RootNavigator, AuthStack, MainTabs
├── screens/         # Pantallas agrupadas por dominio (auth, home, spaces, reservations, profile, checkin)
├── store/           # Estado global con Zustand (authStore)
├── hooks/           # Hooks reutilizables (useFetch, useTheme)
├── theme/           # Tokens de diseño (colores, tipografía)
├── types/           # Tipos de la API
└── utils/           # Utilidades (formateo de fechas)
```

- **Navegación:** `@react-navigation` con un `RootNavigator` que alterna entre `AuthStack` (no autenticado) y `MainTabs` (autenticado).
- **Estado de sesión:** `zustand` (`authStore`).
- **Tokens:** se guardan en **secure storage** del dispositivo (`expo-secure-store`): `access_token`, `refresh_token`, `user_id`. El interceptor de axios inyecta el `Authorization: Bearer` y, ante un `401`, renueva con `POST /auth/refresh` (con cola de requests en espera) antes de cerrar sesión.
- **Formularios y validación:** `react-hook-form` + `zod`.
- **Multi-tenancy:** el backend filtra todo por la organización del token; nunca se envía `organizationId` en el body.

---

## Librerías principales utilizadas

| Librería | Uso |
|----------|-----|
| **Expo** `~54` | Toolchain y runtime de React Native |
| **React Native** `0.81` + **React 19** | Framework de UI mobile |
| **@react-navigation** (native, native-stack, bottom-tabs) | Navegación |
| **Zustand** | Estado global |
| **Axios** | Cliente HTTP con interceptores |
| **react-hook-form** + **@hookform/resolvers** + **Zod** | Formularios y validación |
| **expo-secure-store** | Almacenamiento seguro de tokens |
| **expo-linear-gradient**, **@expo/vector-icons** | UI |
| **react-native-safe-area-context**, **react-native-screens** | Soporte de navegación/safe areas |
| **TypeScript** | Tipado estático |

---

## Requisitos previos

- [Node.js](https://nodejs.org/) 18+ y npm.
- **Expo Go** instalado en tu teléfono (iOS/Android), o un emulador Android / simulador iOS configurado.
- El [backend de Optimeet](../backend) corriendo y accesible desde el dispositivo.

---

## Instrucciones de instalación

Desde la carpeta `mobile-front/`:

```powershell
npm install
```

Esto instala las dependencias del proyecto Expo.

---

## Variables de entorno necesarias

Expo expone al cliente solo las variables con prefijo `EXPO_PUBLIC_`. Crear un archivo **`.env`** en `mobile-front/`:

| Variable | Descripción | Ejemplo |
|----------|-------------|---------|
| `EXPO_PUBLIC_API_URL` | URL base de la API del backend | `http://192.168.0.10:5000/api` |

```dotenv
# mobile-front/.env
EXPO_PUBLIC_API_URL=http://192.168.0.10:5000/api
```

> **Importante:** si probás en un dispositivo físico, **no uses `localhost`** — usá la IP de tu máquina en la red local (ej. `http://192.168.x.x:<puerto>/api`) para que el teléfono pueda alcanzar el backend.

---

## Cómo correr el proyecto en local

```powershell
npm start
```

Esto abre **Expo Dev Tools**; escaneá el QR con la app **Expo Go** para abrir la app en tu teléfono.

### Probar desde un celular físico con Expo Go

Para que la app en el teléfono pueda llegar al backend, ambos tienen que estar en la **misma red WiFi** y el backend debe escuchar en la red local, no solo en `localhost`.

1. **Levantá el backend escuchando en todas las interfaces.** Desde `backend/src/Api`:

   ```powershell
   dotnet run --urls "http://0.0.0.0:5247"
   ```

   > Por defecto `dotnet run` escucha solo en `localhost`, y el celular no puede alcanzarlo. `0.0.0.0` lo expone en la red local. El puerto (`5247`) debe coincidir con el de `EXPO_PUBLIC_API_URL`.

2. **Apuntá `EXPO_PUBLIC_API_URL` a la IP local de tu PC** (no `localhost`). Obtené la IP con `ipconfig` (campo *IPv4*), por ejemplo `http://192.168.0.13:5247/api`.

3. **Si no conecta**, revisá que el **firewall de Windows** permita conexiones entrantes al puerto del backend (la primera vez Windows suele preguntar; aceptá redes privadas).

### Scripts disponibles

| Script | Acción |
|--------|--------|
| `npm start` | Inicia el servidor de desarrollo de Expo |
| `npm run android` | Abre en emulador/dispositivo Android |
| `npm run ios` | Abre en simulador iOS (requiere macOS) |
| `npm run web` | Ejecuta la app en el navegador (`react-native-web`) |
