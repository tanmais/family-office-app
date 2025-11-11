# Family Office Portal - Next.js Application

A comprehensive private equity fund performance dashboard for family offices to track investments, portfolios, transactions, and fund performance metrics.

## Features

- **Dashboard**: Analytics with interactive charts showing fund performance metrics (DPI, TVPI, IRR)
- **Entity Management**: Manage legal entities and organizations
- **Portfolio Management**: Track investment portfolios
- **Fund Manager Directory**: Maintain GP relationships and contact information
- **Securities Management**: Manage individual investment securities/funds
- **Transaction Tracking**: Record capital calls, distributions, and commitments
- **NAV Pricing**: Track historical net asset values
- **User Management**: Admin and user roles

## Technology Stack

- **Framework**: Next.js 16+ with App Router
- **Language**: TypeScript
- **Database**: PostgreSQL (Azure hosted)
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui + Radix UI
- **Charts**: Recharts
- **Date Handling**: date-fns
- **Notifications**: Sonner (toast notifications)

## Prerequisites

- Node.js 18+ installed
- Access to PostgreSQL database (read/write credentials)
- Database schema already set up (uses `collation_storage` schema)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the root directory with your database credentials:

```env
# PostgreSQL Configuration
POSTGRESQL_HOST=vibe-coding.postgres.database.azure.com
POSTGRESQL_PORT=5432
POSTGRESQL_DATABASE=atlantis
POSTGRESQL_USERNAME=your-readwrite-username-here
POSTGRESQL_PASSWORD=your-readwrite-password-here

# Session Configuration
SESSION_SECRET=your-random-secret-key-here
```

**Important**: Replace `your-readwrite-username-here` and `your-readwrite-password-here` with the actual database credentials.

### 3. Run Development Server

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

### 4. Login

Use the demo credentials:
- **Username**: admin
- **Password**: admin
- **Database**: atlantis

## Build for Production

```bash
npm run build
npm start
```

The production build runs on port 3000 by default.

## Project Structure

```
family-office-app/
├── app/                      # Next.js App Router
│   ├── api/                  # API routes
│   │   ├── auth/            # Authentication endpoints
│   │   └── query/           # Database query endpoint
│   ├── dashboard/           # Dashboard page
│   ├── entities/            # Entity management
│   ├── portfolios/          # Portfolio management
│   ├── fund-managers/       # Fund manager directory
│   ├── securities/          # Securities management
│   ├── transactions/        # Transaction tracking
│   ├── prices/              # NAV pricing
│   ├── users/               # User management
│   ├── login/               # Login page
│   └── init-setup/          # Database initialization
├── components/              # React components
│   ├── ui/                  # shadcn/ui components
│   ├── dashboard/           # Dashboard-specific components
│   ├── forms/               # Form components
│   └── tables/              # Table components
├── lib/                     # Utility functions
│   ├── db.ts               # Database connection
│   ├── api.ts              # API helpers
│   └── utils.ts            # General utilities
├── types/                   # TypeScript type definitions
└── public/                  # Static assets
```

## Database Schema

The application uses the existing `collation_storage` PostgreSQL schema with the following tables:

- `users` - User accounts
- `entities` - Legal entities
- `portfolios` - Investment portfolios
- `fund_managers` - GP directory
- `transaction_types` - Transaction codes
- `securities` - Investment securities
- `security_prices` - NAV history
- `transactions` - Transaction records
- `user_permissions` - Access control

## Key Features

### Dashboard Analytics

The dashboard calculates key performance metrics:

- **DPI** (Distributions to Paid-In): `-1 * distributions / contributions`
- **TVPI** (Total Value to Paid-In): `(valuation + distributions) / (-1 * contributions)`
- **IRR** (Internal Rate of Return): Calculated using custom PostgreSQL XIRR function

### Multi-level Filtering

- Filter by date range
- Filter by fund manager, security, entity, or portfolio
- Multi-select filters with "Select All" option

### Transaction Management

- Record commitments, capital calls, and distributions
- Filter transactions by multiple criteria
- Track transaction history with full audit trail

## Security Notes

- This is a **demo application** with simplified authentication
- Production deployments should implement:
  - Real user authentication (NextAuth.js, Auth0, etc.)
  - Role-based access control (RBAC)
  - Row-level security in PostgreSQL
  - API rate limiting
  - Encrypted credentials storage

## Deployment (Azure)

### Option 1: Azure App Service

1. Build the application: `npm run build`
2. Deploy to Azure App Service
3. Set environment variables in Azure App Service Configuration
4. Application runs on Node.js runtime

### Option 2: Azure Container Instances

1. Create Dockerfile (if needed)
2. Build Docker image
3. Push to Azure Container Registry
4. Deploy to Azure Container Instances

### Option 3: Azure Virtual Machine

1. Set up Ubuntu VM
2. Install Node.js 18+
3. Clone/upload application code
4. Install dependencies: `npm install`
5. Build: `npm run build`
6. Run with PM2: `pm2 start npm --name "family-office" -- start`

## Troubleshooting

### Connection Issues

- Verify database credentials in `.env.local`
- Ensure firewall allows connections from your IP
- Check PostgreSQL is accepting SSL connections

### Build Errors

- Clear Next.js cache: `rm -rf .next`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- Check Node.js version: `node --version` (should be 18+)

### Runtime Errors

- Check browser console for client-side errors
- Check terminal/logs for server-side errors
- Verify database schema exists and tables are accessible

## License

ISC

## Support

For issues or questions, please refer to the documentation files:
- `FRONTEND_DOCUMENTATION.md` - Frontend architecture and pages
- `BACKEND_DOCUMENTATION.md` - API endpoints and database info
- `SQL_QUERY_CATALOG.md` - Complete SQL query reference
