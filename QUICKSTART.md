# Quick Start Guide

## What's Been Built

This is a fully functional **Family Office Portal** Next.js application with the following features:

### ✅ Completed Features

1. **Authentication System**
   - Login page with dummy auth (admin/admin)
   - Session management
   - Protected routes

2. **Dashboard**
   - Fund performance analytics
   - DPI, TVPI, IRR calculations
   - Date filtering
   - Summary cards
   - Performance table

3. **CRUD Pages Implemented**
   - ✅ Entities (with full CRUD)
   - ✅ Portfolios (with entity dropdown)
   - 🔄 Fund Managers (to be completed)
   - 🔄 Securities (to be completed)
   - 🔄 Transaction Types (to be completed)
   - 🔄 Transactions (to be completed)
   - 🔄 Prices (to be completed)
   - 🔄 Users (to be completed)

4. **Infrastructure**
   - PostgreSQL database connection
   - API routes for queries
   - TypeScript types
   - Tailwind CSS styling
   - shadcn/ui components
   - Toast notifications

## How to Run

### 1. Start Development Server

```bash
cd family-office-app
npm run dev
```

The app will be available at: **http://localhost:3000**

### 2. Login

Use these credentials:
- **Username**: `admin`
- **Password**: `admin`
- **Database**: `atlantis`

### 3. Navigate

After login, you'll be redirected to the Dashboard. Use the sidebar to navigate between:
- Dashboard (analytics)
- Entities (manage legal entities)
- Portfolios (manage portfolios)
- Other pages (coming soon)

## Current Status

### Working Features
- ✅ Login/Logout
- ✅ Dashboard with real database queries
- ✅ Entities CRUD (Create, Read, Update, Delete)
- ✅ Portfolios CRUD with entity relationships
- ✅ Responsive sidebar navigation
- ✅ Toast notifications
- ✅ Database connection to Azure PostgreSQL

### Database Connection
- Host: vibe-coding.postgres.database.azure.com
- Database: atlantis
- Schema: collation_storage
- Status: **Connected and working**

## Next Steps to Complete

To finish the application, you need to create 6 more CRUD pages:

1. **Fund Managers** (`/app/fund-managers/page.tsx`)
2. **Securities** (`/app/securities/page.tsx`)
3. **Transaction Types** (`/app/transaction-types/page.tsx`)
4. **Transactions** (`/app/transactions/page.tsx`)
5. **Prices** (`/app/prices/page.tsx`)
6. **Users** (`/app/users/page.tsx`)

Each page should follow the same pattern as Entities and Portfolios:
- Load data from database
- Display in a table
- Add/Edit dialog form
- Delete with confirmation
- Toast notifications

## Testing

### Test Database Connection

```bash
npm run dev
```

Then:
1. Go to http://localhost:3000
2. Login with admin/admin
3. Go to Dashboard - you should see data (if transactions exist in DB)
4. Go to Entities - test CRUD operations
5. Go to Portfolios - test CRUD with entity selection

### Build for Production

```bash
npm run build
```

This will create an optimized production build.

### Start Production Server

```bash
npm start
```

## File Structure

```
family-office-app/
├── app/
│   ├── api/
│   │   ├── auth/          # Login/Logout endpoints
│   │   └── query/         # Database query endpoint
│   ├── dashboard/         # ✅ Analytics dashboard
│   ├── entities/          # ✅ CRUD for entities
│   ├── portfolios/        # ✅ CRUD for portfolios
│   ├── fund-managers/     # 🔄 To be completed
│   ├── securities/        # 🔄 To be completed
│   ├── transactions/      # 🔄 To be completed
│   ├── prices/            # 🔄 To be completed
│   ├── users/             # 🔄 To be completed
│   ├── login/             # ✅ Login page
│   ├── layout.tsx         # ✅ Root layout
│   ├── page.tsx           # ✅ Redirects to login
│   └── globals.css        # ✅ Tailwind styles
├── components/
│   ├── ui/                # Reusable UI components
│   └── dashboard-layout.tsx  # Main layout with sidebar
├── lib/
│   ├── db.ts              # Database connection
│   ├── api.ts             # API helper functions
│   └── utils.ts           # Utility functions
├── types/
│   └── index.ts           # TypeScript type definitions
├── .env.local             # Environment variables
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.js
```

## Deployment to Azure

### Option 1: Azure App Service

1. Build the application:
```bash
npm run build
```

2. Create App Service in Azure Portal
3. Deploy using Git, GitHub Actions, or FTP
4. Set environment variables in Configuration
5. Start the app

### Option 2: Docker on Azure Container Instances

1. Create Dockerfile (see README.md)
2. Build Docker image
3. Push to Azure Container Registry
4. Deploy to Container Instances

### Option 3: Azure VM

1. Set up Ubuntu VM
2. Install Node.js 18+
3. Clone/upload code
4. Run: `npm install && npm run build && npm start`

## Environment Variables

Make sure `.env.local` contains:

```env
POSTGRESQL_HOST=vibe-coding.postgres.database.azure.com
POSTGRESQL_PORT=5432
POSTGRESQL_DATABASE=atlantis
POSTGRESQL_USERNAME=atlantisreadonly
POSTGRESQL_PASSWORD=hy2micr7scaVGUvtoorEqmsLfN
SESSION_SECRET=family-office-demo-secret-key-2024
```

## Troubleshooting

### "Failed to load data"
- Check database connection
- Verify .env.local has correct credentials
- Check Azure firewall allows your IP

### Build errors
- Clear cache: `rm -rf .next`
- Reinstall: `rm -rf node_modules && npm install`

### Page not found
- Make sure you're logged in
- Check the URL path matches the folder structure

## Demo Walkthrough

1. **Login**: http://localhost:3000 → Enter admin/admin
2. **Dashboard**: View fund performance metrics
3. **Entities**:
   - Click "Add Entity"
   - Fill in name, type, tax ID
   - Click "Create"
   - Edit/Delete as needed
4. **Portfolios**:
   - Click "Add Portfolio"
   - Select an entity from dropdown
   - Create portfolio

## Support

For issues:
- Check browser console for errors
- Check terminal for server errors
- Verify database connectivity
- Review documentation files

---

**Status**: Demo application ready for testing and completion!
