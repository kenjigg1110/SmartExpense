# SmartExpense: gestor inteligente de gastos personales con IA

Aplicación web para registrar ingresos y gastos, ver estadísticas de tus finanzas y recibir análisis y recomendaciones personalizadas generadas con **Google Gemini**.

> Proyecto universitario de Ingeniería en Computación.

---

## Índice

1. [Problema y solución](#1-problema-y-solución)
2. [Tecnologías](#2-tecnologías)
3. [Arquitectura](#3-arquitectura)
4. [Estructura de carpetas](#4-estructura-de-carpetas)
5. [Modelos de base de datos](#5-modelos-de-base-de-datos)
6. [Instalación y ejecución local](#6-instalación-y-ejecución-local)
7. [Configurar MongoDB Atlas](#7-configurar-mongodb-atlas)
8. [Obtener una API Key de Gemini](#8-obtener-una-api-key-de-gemini)
9. [Endpoints de la API](#9-endpoints-de-la-api)
10. [Cómo probar cada módulo](#10-cómo-probar-cada-módulo)
11. [Funcionalidades implementadas y pendientes](#11-funcionalidades-implementadas-y-pendientes)
12. [Despliegue en Render](#12-despliegue-en-render)
13. [Guía para el equipo](#13-guía-para-el-equipo)

---

## 1. Problema y solución

Muchas personas no llevan control de sus ingresos y gastos, no saben en qué se va la mayor parte de su dinero y les cuesta administrar un presupuesto.

**SmartExpense** permite:

- Registrar ingresos y gastos en pesos mexicanos (MXN).
- Ver un dashboard con totales del mes, balance, % gastado y gráficas.
- Recibir una **sugerencia automática de categoría** al registrar un gasto (IA).
- Obtener un **análisis financiero personalizado** con hábitos, gastos reducibles y consejos de ahorro (IA).

## 2. Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | Vue 3 + Vite, Vue Router, Chart.js, CSS propio (responsive) |
| Backend | Node.js + Express 5 |
| Base de datos | MongoDB (Atlas) con Mongoose |
| Autenticación | JWT (`jsonwebtoken`) y contraseñas cifradas con bcrypt (`bcryptjs`) |
| IA | Google Gemini (`@google/genai`) con respuestas JSON estructuradas |

> `bcryptjs` es la implementación en JavaScript puro del algoritmo bcrypt. Se eligió porque no necesita compilar código nativo (evita errores de instalación en Windows y en Render).

## 3. Arquitectura

```
┌──────────────────────┐   HTTP + JSON   ┌───────────────────────────┐        ┌──────────────┐
│  Frontend (Vue 3)    │ ──────────────► │  Backend (Express)        │ ─────► │ MongoDB Atlas│
│  - Vistas y gráficas │  Authorization: │  - Rutas / controladores  │        └──────────────┘
│  - Guarda el JWT     │  Bearer <JWT>   │  - Validación y cálculos  │
│  - SIN claves        │ ◄────────────── │  - GEMINI_API_KEY (.env)  │ ─────► ┌──────────────┐
└──────────────────────┘                 └───────────────────────────┘        │ Google Gemini│
                                                                               └──────────────┘
```

Principios clave:

- **Cliente-servidor separado**: el frontend solo muestra datos; toda la lógica y los cálculos (ingresos, gastos, balance, porcentajes) se hacen en el backend con agregaciones de MongoDB.
- **Seguridad**: la API Key de Gemini vive solo en `backend/.env`. Cada consulta a la base de datos filtra por el usuario autenticado (`user: req.user._id`), así nadie puede ver ni modificar datos ajenos.
- **IA tolerante a fallos**:
  - *Clasificación*: si Gemini no está configurado o falla, se usa un clasificador local por palabras clave (`services/categoryRules.js`).
  - *Análisis*: si Gemini falla, se siguen mostrando las estadísticas calculadas por el backend junto con un aviso.
- **Privacidad**: a Gemini solo se envía un resumen anónimo (totales, categorías y hasta 40 gastos con descripción recortada). Nunca se envían nombre, correo ni IDs.
- **La IA no calcula cifras**: los montos que ves en el análisis provienen del backend; la IA solo aporta interpretación y texto.

Flujo de una petición en el backend:

```
routes/  →  middleware/auth.js (verifica JWT)  →  controllers/  →  services/ + models/  →  respuesta JSON
                                                       │
                                     errores → middleware/errorHandler.js → { message, details }
```

## 4. Estructura de carpetas

```
SmartExpense/
├── README.md
├── .gitignore
├── backend/
│   ├── server.js                 # Punto de entrada: conecta a MongoDB y arranca el servidor
│   ├── app.js                    # Configuración de Express (CORS, JSON, rutas, errores)
│   ├── package.json
│   ├── .env.example              # Plantilla de variables de entorno
│   ├── config/
│   │   ├── env.js                # Lee y valida variables de entorno
│   │   └── db.js                 # Conexión a MongoDB
│   ├── constants/
│   │   └── categories.js         # Tipos y categorías (fuente única de verdad)
│   ├── models/
│   │   ├── User.js
│   │   └── Transaction.js
│   ├── middleware/
│   │   ├── auth.js               # Protege rutas privadas (JWT)
│   │   └── errorHandler.js       # Respuestas de error uniformes
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── transactionController.js
│   │   ├── dashboardController.js
│   │   └── aiController.js
│   ├── routes/
│   │   ├── index.js              # Une todas las rutas bajo /api
│   │   ├── authRoutes.js
│   │   ├── transactionRoutes.js
│   │   ├── dashboardRoutes.js
│   │   └── aiRoutes.js
│   ├── services/
│   │   ├── statsService.js       # Todos los cálculos financieros
│   │   ├── geminiService.js      # Comunicación con Gemini (JSON estructurado)
│   │   └── categoryRules.js      # Clasificador de respaldo sin IA
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── dates.js
│   │   ├── token.js
│   │   └── validators.js         # Validación de datos de entrada
│   └── scripts/
│       └── seedDemo.js           # Crea un usuario con DATOS DE DEMOSTRACIÓN
└── frontend/
    ├── index.html
    ├── vite.config.js            # Proxy /api → backend en desarrollo
    ├── package.json
    ├── .env.example
    ├── public/favicon.svg
    └── src/
        ├── main.js
        ├── App.vue
        ├── assets/main.css       # Paleta de colores y estilos globales
        ├── router/index.js       # Rutas + guardias de autenticación
        ├── store/auth.js         # Estado de sesión (token y usuario)
        ├── services/             # Llamadas HTTP al backend
        │   ├── api.js
        │   ├── authService.js
        │   ├── transactionService.js
        │   ├── dashboardService.js
        │   └── aiService.js
        ├── utils/
        │   ├── format.js         # Moneda MXN y fechas
        │   └── categoryColors.js
        ├── components/           # Componentes reutilizables
        │   ├── AppLayout.vue     # Menú lateral + contenido
        │   ├── AuthLayout.vue    # Diseño de login/registro
        │   ├── AppIcon.vue  BrandLogo.vue  PageHeader.vue
        │   ├── StatCard.vue  BaseChart.vue  TransactionList.vue
        │   ├── TransactionForm.vue   # Incluye sugerencia de categoría con IA
        │   └── AlertMessage.vue  LoadingState.vue  EmptyState.vue  ConfirmDialog.vue
        └── views/
            ├── LoginView.vue  RegisterView.vue
            ├── DashboardView.vue
            ├── TransactionsView.vue      # Mis movimientos
            ├── TransactionFormView.vue   # Agregar / editar movimiento
            ├── AiAnalysisView.vue        # Análisis con IA
            └── ProfileView.vue           # Mi perfil
```

## 5. Modelos de base de datos

### `User` (colección `users`)

| Campo | Tipo | Reglas |
|---|---|---|
| `name` | String | obligatorio, 2–60 caracteres |
| `email` | String | obligatorio, único, en minúsculas |
| `password` | String | hash bcrypt; `select: false` (nunca se devuelve) |
| `createdAt`, `updatedAt` | Date | automáticos |

### `Transaction` (colección `transactions`)

| Campo | Tipo | Reglas |
|---|---|---|
| `user` | ObjectId → User | obligatorio; dueño del movimiento |
| `description` | String | 2–120 caracteres |
| `amount` | Number | > 0, en MXN, redondeado a 2 decimales |
| `type` | String | `ingreso` o `gasto` |
| `category` | String | debe pertenecer a las categorías del tipo |
| `date` | Date | día del movimiento (medianoche UTC) |
| `createdAt`, `updatedAt` | Date | automáticos |

Índice: `{ user: 1, date: -1 }`.

**Categorías de gasto:** Alimentación, Transporte, Entretenimiento, Servicios, Educación, Salud, Compras, Otros.
**Categorías de ingreso:** Salario, Beca, Freelance, Ventas, Regalos, Otros.
Se definen en `backend/constants/categories.js`; el frontend las pide al backend, así que solo hay que modificarlas en ese archivo.

## 6. Instalación y ejecución local

### Requisitos

- Node.js 20 o superior (`node -v`)
- Una base de datos MongoDB (recomendado: MongoDB Atlas gratuito, ver sección 7)
- (Opcional) API Key de Gemini (sección 8)

### Paso 1: Backend

```bash
cd backend
npm install
cp .env.example .env      # En Windows PowerShell: Copy-Item .env.example .env
```

Edita `backend/.env` y completa al menos `MONGODB_URI` y `JWT_SECRET`. El backend **no arranca** si `JWT_SECRET` es el valor de ejemplo, mide menos de 32 caracteres o es muy repetitivo. Para generar un secreto seguro:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Arranca el servidor:

```bash
npm run dev     # modo desarrollo (se reinicia al guardar cambios)
# o
npm start
```

Debes ver:

```
[OK] MongoDB conectado: ...
[OK] SmartExpense API escuchando en http://localhost:4000
```

### Paso 2: Frontend (en otra terminal)

```bash
cd frontend
npm install
npm run dev
```

Abre **http://localhost:5173**. En desarrollo no necesitas `frontend/.env`: Vite reenvía `/api` al backend (`vite.config.js`).

### Paso 3 (opcional): datos de demostración

```bash
cd backend
npm run seed:demo
```

Crea la cuenta **demo@smartexpense.dev / Demo1234** con unos 29 movimientos de ejemplo marcados con “(demo)”. Solo modifica esa cuenta.

## 7. Configurar MongoDB Atlas

1. Crea una cuenta en <https://www.mongodb.com/cloud/atlas/register>.
2. Crea un **cluster gratuito** (plan *Free / M0*). Elige la región más cercana.
3. En **Database Access** → *Add New Database User*: crea un usuario y contraseña (rol *Read and write to any database*). Evita caracteres especiales en la contraseña o codifícalos en URL (`@` → `%40`).
4. En **Network Access** → *Add IP Address*:
   - Para desarrollo: *Add Current IP Address*.
   - Para Render: `0.0.0.0/0` (Render gratuito no tiene IP fija). La seguridad depende entonces de un usuario y contraseña fuertes.
5. En el cluster → **Connect** → *Drivers* → copia la cadena de conexión:
   ```
   mongodb+srv://USUARIO:CONTRASENA@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Agrega el nombre de la base de datos después de `.net/`:
   ```
   mongodb+srv://USUARIO:CONTRASENA@cluster0.xxxxx.mongodb.net/smartexpense?retryWrites=true&w=majority
   ```
7. Pégala en `MONGODB_URI` dentro de `backend/.env`.

**Alternativa local:** instala MongoDB Community y usa `MONGODB_URI=mongodb://127.0.0.1:27017/smartexpense`.

## 8. Obtener una API Key de Gemini

1. Entra a **Google AI Studio**: <https://aistudio.google.com/apikey> con tu cuenta de Google.
2. Presiona **Create API key** (elige o crea un proyecto de Google Cloud).
3. Copia la clave y pégala en `GEMINI_API_KEY` dentro de `backend/.env`.
4. Reinicia el backend. `GET http://localhost:4000/api/health` debe mostrar `"ai": "configurada"`.

Notas:

- **Nunca** pongas la clave en el frontend ni la subas a GitHub (`.env` está en `.gitignore`).
- El modelo se configura con `GEMINI_MODEL` (por defecto `gemini-3.8-flash`). Google retira modelos con el tiempo; si recibes un error de “modelo no encontrado”, consulta la lista vigente en <https://ai.google.dev/gemini-api/docs/models> y cambia solo esa variable.
- El plan gratuito tiene límites de peticiones por minuto. Si se superan, la app sigue funcionando con los respaldos descritos.

## 9. Endpoints de la API

Base: `http://localhost:4000/api`. Las rutas marcadas como **(privada)** requieren el encabezado `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Estado de la API, la base de datos y la IA |
| POST | `/auth/register` | `{ name, email, password }` → `{ token, user }` |
| POST | `/auth/login` | `{ email, password }` → `{ token, user }` |
| GET (privada) | `/auth/me` | Datos del usuario actual |
| PUT (privada) | `/auth/me` | `{ name }` actualiza el perfil |
| GET (privada) | `/transactions/categories` | Categorías por tipo |
| GET (privada) | `/transactions` | Lista paginada. Filtros: `type`, `category`, `startDate`, `endDate` (AAAA-MM-DD), `page`, `limit`. Incluye `totals` del filtro |
| GET (privada) | `/transactions/:id` | Un movimiento propio |
| POST (privada) | `/transactions` | `{ description, amount, type, category, date }` |
| PUT (privada) | `/transactions/:id` | Mismo cuerpo que POST |
| DELETE (privada) | `/transactions/:id` | Elimina (204) |
| GET (privada) | `/dashboard/summary?month=AAAA-MM` | Totales, gastos por categoría, tendencia de 6 meses y recientes |
| POST (privada) | `/ai/classify` | `{ description }` → `{ category, source: "ia" \| "reglas" }` |
| POST (privada) | `/ai/analysis` | `{ months: 1 \| 3 \| 6 }` → `{ period, stats, analysis \| null, message? }` |

Formato de errores: `{ "message": "...", "details": { "campo": "mensaje" } }`.

Ejemplo de respuesta de `analysis`:

```json
{
  "summary": "Tus gastos representan el 55% de tus ingresos...",
  "topCategories": [{ "category": "Servicios", "total": 19500, "percentage": 59.8, "comment": "..." }],
  "habits": ["..."],
  "reducibleExpenses": [{ "category": "Entretenimiento", "suggestion": "...", "estimatedMonthlySaving": 300 }],
  "recommendations": ["..."],
  "savingTips": ["..."]
}
```

## 10. Cómo probar cada módulo

Con backend y frontend corriendo:

### Módulo 1: conexión backend con MongoDB
- Abre <http://localhost:4000/api/health> → `"status": "ok", "database": "conectada"`.
- Si falla: revisa `MONGODB_URI`, usuario/contraseña de Atlas y *Network Access*.

### Módulo 2: registro, login y cierre de sesión
1. Ve a <http://localhost:5173> → te redirige a **/login** (rutas protegidas).
2. Clic en *Regístrate*. Prueba primero datos inválidos (correo mal escrito, contraseña corta) y verifica los mensajes.
3. Regístrate correctamente → entras al Dashboard.
4. En Atlas → *Browse Collections* → `users`: la contraseña aparece como hash `$2b$10$...`, no en texto plano.
5. *Cerrar sesión* (menú lateral o *Mi perfil*) → vuelves al login; intentar abrir `/dashboard` te regresa al login.
6. Inicia sesión con una contraseña incorrecta → “Correo o contraseña incorrectos”.

### Módulo 3: movimientos (CRUD)
1. *Agregar movimiento* → registra un **ingreso** (ej. “Pago de nómina”, 10000, Salario).
2. Registra un **gasto** “Comida en McDonald’s”: al salir del campo descripción se sugiere **Alimentación**.
3. En *Mis movimientos*: prueba los filtros por tipo, categoría y fechas; los totales de arriba cambian con el filtro.
4. Edita un movimiento (botón *Editar*, ícono de lápiz) y elimínalo (botón *Eliminar*, ícono de papelera; pide confirmación).
5. **Aislamiento:** crea un segundo usuario en otra ventana privada; no debe ver los movimientos del primero.

### Módulo 4: dashboard
- Las tarjetas muestran ingresos, gastos, balance y % gastado del mes seleccionado.
- Comprueba a mano: balance = ingresos − gastos; % = gastos / ingresos × 100.
- Cambia el mes con el selector; la dona y las barras se actualizan.
- Tip: `npm run seed:demo` y entra con la cuenta demo para ver gráficas con datos.

### Módulo 5: IA
- **Sin API key:** la sugerencia de categoría dice “Sugerida por reglas locales” y *Análisis con IA* muestra un aviso, pero las estadísticas siguen visibles.
- **Con API key:** la sugerencia dice “Categoría sugerida por IA”. En *Análisis con IA* → *Analizar mis gastos* aparecen resumen, categorías principales, hábitos, gastos reducibles, recomendaciones y consejos.
- **Prueba de fallo:** pon una clave inválida en `GEMINI_API_KEY`, reinicia y verifica que la app siga funcionando (la terminal muestra `[AVISO] ... falló`).

### Probar la API sin frontend (opcional)
Con la extensión *Thunder Client* / Postman, o desde la terminal:

```bash
curl -X POST http://localhost:4000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"demo@smartexpense.dev\",\"password\":\"Demo1234\"}"
curl http://localhost:4000/api/dashboard/summary -H "Authorization: Bearer <TOKEN>"
```

## 11. Funcionalidades implementadas y pendientes

### Implementadas (versión 1.0)
- Registro, inicio y cierre de sesión con JWT y bcrypt.
- Rutas privadas protegidas en backend y frontend; expiración de sesión controlada.
- Cada usuario solo puede ver, editar y eliminar sus propios movimientos.
- CRUD de ingresos y gastos con validación en frontend y backend.
- Historial con filtros por tipo, categoría y rango de fechas, paginación y totales.
- Dashboard: ingresos, gastos, balance, % gastos/ingresos, dona por categoría, barras de 6 meses y movimientos recientes.
- Clasificación de gastos con Gemini, con respaldo por palabras clave.
- Análisis financiero con Gemini en JSON estructurado y visualización en tarjetas.
- Edición del nombre en *Mi perfil*.
- Diseño responsive (menú lateral en escritorio, menú desplegable en celular).
- Script de datos de demostración.
- Límite de intentos (*rate limiting*): 10 inicios de sesión fallidos por IP cada 15 min y 5 registros por IP cada hora.
- No se permiten movimientos con fecha futura.
- Pruebas automatizadas del backend con el ejecutor integrado de Node (`npm test` en `backend/`).

### Pendientes / ideas para siguientes entregas
- Cambio de contraseña y recuperación por correo.
- Presupuestos mensuales por categoría con alertas.
- Exportar movimientos a CSV/PDF.
- Guardar el historial de análisis de IA para no repetir llamadas.
- Límite de peticiones (*rate limiting*) en los endpoints de IA.
- Más pruebas automatizadas (frontend y endpoints con base de datos).
- Categorías personalizadas por usuario.
- Modo oscuro.
- Guardar montos en centavos (enteros) para evitar errores de redondeo en cifras muy grandes.

## 12. Despliegue en Render

Se despliegan **dos servicios**: el backend como *Web Service* y el frontend como *Static Site*. Antes, sube el proyecto a GitHub (sin archivos `.env`).

### 12.1 Backend (Web Service)
1. En <https://render.com> → **New → Web Service** → conecta tu repositorio.
2. Configuración:
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance type:** Free
3. En **Environment** agrega las variables:
   | Variable | Valor |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | tu cadena de Atlas |
   | `JWT_SECRET` | una cadena aleatoria larga (distinta a la de desarrollo) |
   | `JWT_EXPIRES_IN` | `1d` |
   | `GEMINI_API_KEY` | tu API key |
   | `GEMINI_MODEL` | `gemini-3.8-flash` |
   | `CLIENT_URL` | URL del frontend (la pondrás después del paso 12.2) |
   | `TRUST_PROXY` | `1` (Render pone un proxy delante; así el límite de intentos usa la IP real del usuario) |
   No definas `PORT`: Render lo asigna automáticamente.
4. **Health Check Path:** `/api/health`.
5. Despliega y copia la URL, por ejemplo `https://smartexpense-api.onrender.com`.
6. En Atlas → *Network Access* permite `0.0.0.0/0`.

### 12.2 Frontend (Static Site)
1. **New → Static Site** → mismo repositorio.
2. Configuración:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
3. Variable de entorno: `VITE_API_URL` = URL del backend **sin** `/api` (ej. `https://smartexpense-api.onrender.com`).
4. En **Redirects/Rewrites** agrega una regla para que funcione Vue Router:
   - Source: `/*` → Destination: `/index.html` → Action: **Rewrite**.
5. Despliega y copia la URL (ej. `https://smartexpense.onrender.com`).

### 12.3 Conectar ambos
- Regresa al backend y pon `CLIENT_URL=https://smartexpense.onrender.com` (sin `/` final). Se pueden poner varias separadas por coma.
- Guarda; Render redepliega automáticamente.

> En el plan gratuito, el backend se “duerme” tras 15 min sin uso; la primera petición puede tardar ~30–60 s.

## 13. Guía para el equipo

- **¿Dónde agrego una ruta nueva?** Crea el controlador en `backend/controllers/`, la ruta en `backend/routes/` y regístrala en `routes/index.js`.
- **¿Dónde están los cálculos?** En `backend/services/statsService.js`. No dupliques cálculos en el frontend.
- **¿Cómo lanzo un error?** `throw ApiError.badRequest('mensaje', { campo: 'detalle' })`. Express 5 lo captura y `errorHandler` responde.
- **¿Cómo llamo a la API desde Vue?** Usa o amplía los archivos de `frontend/src/services/`; nunca uses `fetch` directo en una vista.
- **¿Cambiar colores?** Variables CSS al inicio de `frontend/src/assets/main.css`.
- **¿Cambiar categorías?** Solo en `backend/constants/categories.js` (y opcionalmente su color en `frontend/src/utils/categoryColors.js`).
- Usen ramas (`git checkout -b feature/nombre`) y *pull requests* para no pisarse el trabajo.

## Equipo de desarrollo

SmartExpense fue desarrollado como un proyecto en equipo por:

- **Kenji Shaday Pérez Kosonoy**
- **Abel Eduardo Solis Lopez**



---

## Capturas de pantalla

### Inicio de sesión
![Inicio de sesión de SmartExpense](docs/login.png)

### Dashboard principal
![Dashboard principal de SmartExpense](docs/dashboard.png)

### Gestión de transacciones
![Gestión de transacciones de SmartExpense](docs/transacciones.png)

### Análisis financiero con IA
![Análisis financiero con IA de SmartExpense](docs/analisis-ia.png)
