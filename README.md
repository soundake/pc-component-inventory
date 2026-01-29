# PC Component Inventory - Server Version

Webová aplikace pro evidenci počítačů a jejich komponent s podporou více uživatelů, Google přihlášením a sdílením sestav.

## Funkce

- **Google OAuth přihlášení** - bezpečná autentizace přes Google účet
- **Správa počítačů** - přidávání, editace, mazání, duplikování PC sestav
- **Komponenty** - 16 typů komponent se specifickými vlastnostmi
- **Sdílení** - sdílení sestav s ostatními uživateli (prohlížení/editace)
- **Veřejné odkazy** - generování veřejných odkazů pro sdílení bez přihlášení
- **Export/Import** - YAML export a import dat
- **Responzivní design** - funguje na desktopu i mobilu
- **Tmavý/světlý motiv** - přepínatelný vzhled

## Požadavky

- Node.js 18+
- MongoDB Atlas účet (nebo lokální MongoDB)
- Google Cloud Console projekt pro OAuth

## Instalace

### 1. Klonování a instalace závislostí

```bash
cd server-version
npm install
```

### 2. Nastavení MongoDB Atlas

1. Vytvořte účet na [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Vytvořte nový cluster (Free tier stačí)
3. V "Database Access" vytvořte uživatele s heslem
4. V "Network Access" povolte přístup (0.0.0.0/0 pro development)
5. Získejte connection string z "Connect" → "Connect your application"

### 3. Nastavení Google OAuth

1. Jděte na [Google Cloud Console](https://console.cloud.google.com/)
2. Vytvořte nový projekt nebo vyberte existující
3. Jděte do "APIs & Services" → "Credentials"
4. Klikněte "Create Credentials" → "OAuth client ID"
5. Vyberte "Web application"
6. Přidejte Authorized redirect URIs:
   - Pro development: `http://localhost:3000/auth/google/callback`
   - Pro production: `https://vase-domena.vercel.app/auth/google/callback`
7. Zkopírujte Client ID a Client Secret

### 4. Konfigurace prostředí

Vytvořte soubor `.env` z šablony:

```bash
cp .env.example .env
```

Upravte hodnoty v `.env`:

```env
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/pc-inventory
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
SESSION_SECRET=nahodny-retezec-pro-sifrovani-session
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

### 5. Spuštění

```bash
# Development s auto-reload
npm run dev

# Production
npm start
```

Aplikace běží na `http://localhost:3000`

## Deployment na Vercel

### 1. Připravte Vercel

1. Nainstalujte Vercel CLI: `npm i -g vercel`
2. Přihlaste se: `vercel login`

### 2. Nastavte environment variables

V Vercel dashboardu nebo přes CLI nastavte:

```
MONGODB_URI=mongodb+srv://...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=https://vase-app.vercel.app/auth/google/callback
SESSION_SECRET=...
CLIENT_URL=https://vase-app.vercel.app
NODE_ENV=production
```

### 3. Deploy

```bash
vercel
```

### 4. Aktualizujte Google OAuth

V Google Cloud Console přidejte production callback URL:
`https://vase-app.vercel.app/auth/google/callback`

## API Endpoints

### Autentizace
- `GET /auth/google` - Spustí Google OAuth flow
- `GET /auth/google/callback` - OAuth callback
- `GET /auth/user` - Vrátí info o přihlášeném uživateli
- `POST /auth/logout` - Odhlášení

### Počítače
- `GET /api/computers` - Seznam všech počítačů uživatele
- `GET /api/computers/:id` - Detail počítače
- `POST /api/computers` - Vytvoření počítače
- `PUT /api/computers/:id` - Aktualizace počítače
- `DELETE /api/computers/:id` - Smazání počítače
- `POST /api/computers/:id/duplicate` - Duplikování počítače

### Komponenty
- `POST /api/computers/:id/components` - Přidání komponenty
- `PUT /api/computers/:id/components/:cid` - Aktualizace komponenty
- `DELETE /api/computers/:id/components/:cid` - Smazání komponenty
- `POST /api/computers/:id/components/:cid/move` - Přesun komponenty

### Sdílení
- `POST /api/computers/:id/share` - Sdílení s uživatelem
- `DELETE /api/computers/:id/share/:uid` - Odebrání sdílení
- `POST /api/computers/:id/public-link` - Vytvoření veřejného odkazu
- `DELETE /api/computers/:id/public-link` - Zrušení veřejného odkazu
- `GET /api/shared/:link` - Přístup přes veřejný odkaz

### Export/Import
- `GET /api/export` - Export dat jako JSON
- `POST /api/import` - Import dat z JSON

## Struktura projektu

```
server-version/
├── config/
│   └── passport.js      # Google OAuth konfigurace
├── models/
│   ├── User.js          # Model uživatele
│   └── Computer.js      # Model počítače a komponent
├── routes/
│   ├── auth.js          # Autentizační routy
│   └── api.js           # API routy
├── public/
│   ├── index.html       # Frontend HTML
│   ├── app.js           # Frontend JavaScript
│   ├── styles.css       # CSS styly
│   └── favicon.svg      # Ikona
├── server.js            # Hlavní server
├── package.json
├── vercel.json          # Vercel konfigurace
├── .env.example         # Šablona environment variables
└── README.md
```

## Licence

MIT
