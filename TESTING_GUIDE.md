# Testing Guide - Family Office Portal

## 🚀 Server Status

**✅ Development server is running!**

- **URL**: http://localhost:3000
- **Status**: Active and responding
- **Environment**: Development mode with hot-reload

---

## 📋 Testing Checklist

### 1️⃣ Test Authentication

**Steps:**
1. Open browser to: http://localhost:3000
2. You should automatically be redirected to `/login`
3. Enter credentials:
   - **Username**: `admin`
   - **Password**: `admin`
   - **Database**: `atlantis`
4. Click "Login"

**Expected Result:**
- ✅ Success toast notification appears
- ✅ Redirected to Dashboard at `/dashboard`
- ✅ Sidebar navigation is visible

**What to Check:**
- Login form validation works
- Error handling for wrong credentials
- Redirect after successful login

---

### 2️⃣ Test Dashboard

**Location:** http://localhost:3000/dashboard

**What to Test:**

#### A. Summary Cards
- Total Commitment
- Contributions
- Distributions
- Current Value

**Expected:**
- If you have data in the database, numbers should appear
- If no data, should show $0 or "No data available"

#### B. Performance Table
Check for columns:
- Entity
- Portfolio
- Fund Manager
- Fund
- Commitment
- Contributions
- Distributions
- Valuation
- DPI
- TVPI
- IRR

**Expected:**
- Table renders without errors
- If data exists, it shows with proper formatting
- Currency values display as $X,XXX
- Percentages display as X.XX%

#### C. Date Filter
1. Click the date picker
2. Select a different date
3. Dashboard should reload with data for that date

**Expected:**
- Date picker works
- Data updates when date changes
- Loading state appears during update

**SQL Query Being Used:**
```sql
-- Complex query with XIRR function
-- Aggregates transactions, prices, and calculates metrics
```

---

### 3️⃣ Test Entities Page

**Location:** http://localhost:3000/entities

#### A. View Entities
**Expected:**
- Table shows existing entities from database
- If empty, shows "No entities found"
- Table has columns: Name, Type, Tax ID, Description, Actions

#### B. Create Entity
**Steps:**
1. Click "Add Entity" button
2. Fill in form:
   - **Name** (required): "Test Family Trust"
   - **Type**: "Trust"
   - **Tax ID**: "12-3456789"
   - **Description**: "Test entity for family office"
3. Click "Create"

**Expected:**
- ✅ Success toast: "Entity created successfully"
- ✅ Dialog closes
- ✅ New entity appears in table
- ✅ Database row inserted

**Database Query:**
```sql
INSERT INTO collation_storage.entities (name, type, tax_id, description)
VALUES ($1, $2, $3, $4)
```

#### C. Edit Entity
**Steps:**
1. Click pencil icon on any entity row
2. Modify the name or other fields
3. Click "Update"

**Expected:**
- ✅ Form pre-fills with existing data
- ✅ Success toast: "Entity updated successfully"
- ✅ Table reflects changes
- ✅ Database row updated

**Database Query:**
```sql
UPDATE collation_storage.entities
SET name = $1, type = $2, tax_id = $3, description = $4, updated_at = CURRENT_TIMESTAMP
WHERE id = $5
```

#### D. Delete Entity
**Steps:**
1. Click trash icon on any entity row
2. Confirm deletion in browser alert
3. Check table updates

**Expected:**
- ✅ Confirmation dialog appears
- ✅ Success toast: "Entity deleted successfully"
- ✅ Entity removed from table
- ✅ Soft delete (is_active = false)

**Database Query:**
```sql
UPDATE collation_storage.entities SET is_active = false WHERE id = $1
```

---

### 4️⃣ Test Portfolios Page

**Location:** http://localhost:3000/portfolios

#### A. View Portfolios
**Expected:**
- Table shows existing portfolios
- Shows related entity name
- Columns: Name, Entity, Description, Actions

#### B. Create Portfolio
**Steps:**
1. Click "Add Portfolio" button
2. Fill in form:
   - **Name** (required): "Growth Portfolio"
   - **Entity** (required): Select from dropdown
   - **Description**: "Focused on high-growth PE funds"
3. Click "Create"

**Expected:**
- ✅ Entity dropdown populated from database
- ✅ Form validation requires name and entity
- ✅ Success toast appears
- ✅ New portfolio in table with entity name

**Database Queries:**
```sql
-- Load entities for dropdown
SELECT id, name FROM collation_storage.entities WHERE is_active = true ORDER BY name

-- Create portfolio
INSERT INTO collation_storage.portfolios (name, entity_id, description)
VALUES ($1, $2, $3)
```

#### C. Edit Portfolio
**Steps:**
1. Click pencil icon
2. Change entity or other fields
3. Click "Update"

**Expected:**
- ✅ Dropdown shows current entity selected
- ✅ Can change to different entity
- ✅ Updates successfully

#### D. Delete Portfolio
**Steps:**
1. Click trash icon
2. Confirm deletion

**Expected:**
- ✅ Soft delete works
- ✅ Portfolio removed from list

---

### 5️⃣ Test Navigation

**Steps:**
1. Use sidebar to navigate between pages:
   - Dashboard
   - Entities
   - Portfolios
   - (Other pages not yet implemented)

**Expected:**
- ✅ Sidebar active state highlights current page
- ✅ Mobile menu works (test on smaller screen)
- ✅ Page transitions work smoothly
- ✅ No console errors

---

### 6️⃣ Test Logout

**Steps:**
1. Click "Logout" button in sidebar (bottom)
2. Should redirect to login page

**Expected:**
- ✅ Session cleared
- ✅ LocalStorage cleared
- ✅ Redirected to `/login`
- ✅ Cannot access protected pages without login

---

## 🔍 Database Verification

You can verify data directly in the database:

### Check if entities were created:
```sql
SELECT * FROM collation_storage.entities WHERE is_active = true;
```

### Check if portfolios were created:
```sql
SELECT p.*, e.name as entity_name
FROM collation_storage.portfolios p
LEFT JOIN collation_storage.entities e ON p.entity_id = e.id
WHERE p.is_active = true;
```

### Check for existing fund data:
```sql
SELECT COUNT(*) FROM collation_storage.transactions;
SELECT COUNT(*) FROM collation_storage.securities;
SELECT COUNT(*) FROM collation_storage.fund_managers;
```

---

## 🐛 Common Issues & Solutions

### Issue: "Failed to load data"
**Solutions:**
1. Check browser console for errors
2. Check terminal for database errors
3. Verify database credentials in `.env.local`
4. Check Azure firewall allows your IP

**Test database connection:**
```bash
# From the terminal, check if server logs show connection errors
# Look for PostgreSQL connection messages
```

### Issue: Dashboard shows $0 everywhere
**Cause:** No transaction data in database yet

**Solutions:**
1. Data needs to exist in these tables:
   - `collation_storage.transactions`
   - `collation_storage.security_prices`
   - `collation_storage.securities`
   - `collation_storage.portfolios`
   - `collation_storage.entities`
   - `collation_storage.fund_managers`

2. Check if data exists:
```sql
SELECT
  (SELECT COUNT(*) FROM collation_storage.entities) as entities,
  (SELECT COUNT(*) FROM collation_storage.portfolios) as portfolios,
  (SELECT COUNT(*) FROM collation_storage.fund_managers) as fund_managers,
  (SELECT COUNT(*) FROM collation_storage.securities) as securities,
  (SELECT COUNT(*) FROM collation_storage.transactions) as transactions,
  (SELECT COUNT(*) FROM collation_storage.security_prices) as prices;
```

### Issue: Dropdown is empty in Portfolios
**Cause:** No entities exist yet

**Solution:**
1. Go to Entities page first
2. Create at least one entity
3. Then create portfolios

### Issue: Page not found
**Solution:**
- Only these pages are implemented:
  - ✅ /login
  - ✅ /dashboard
  - ✅ /entities
  - ✅ /portfolios
- Other pages return 404 (not yet built)

### Issue: Build errors
**Solutions:**
```bash
# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules
npm install

# Rebuild
npm run build
```

---

## 📊 Expected Data Flow

### For Dashboard to work fully:
1. **Entities** → Create legal entities
2. **Portfolios** → Create portfolios under entities
3. **Fund Managers** → Add GP firms (page not built yet)
4. **Securities** → Add funds (page not built yet)
5. **Transaction Types** → Define COMMITMENT, CAPITAL CALL, DISTRIBUTION (page not built yet)
6. **Transactions** → Record actual transactions (page not built yet)
7. **Prices** → Add NAV prices (page not built yet)

### Current Testing Scope:
Since only Entities and Portfolios are built, you can:
- ✅ Create and manage entities
- ✅ Create and manage portfolios linked to entities
- ✅ Test CRUD operations
- ✅ Test navigation
- ✅ View Dashboard structure (may be empty without transaction data)

---

## 🎯 Testing Priority

### High Priority (Test Now):
1. ✅ Login/Logout flow
2. ✅ Entities CRUD (all operations)
3. ✅ Portfolios CRUD (all operations)
4. ✅ Navigation between pages
5. ✅ Mobile responsiveness (sidebar menu)

### Medium Priority:
1. Dashboard date filtering
2. Toast notifications
3. Form validation
4. Error handling

### Low Priority:
1. Performance with large datasets
2. Edge cases
3. Browser compatibility

---

## 📱 Mobile Testing

**Resize browser window to test:**
- Sidebar should hide on small screens
- Menu icon (hamburger) appears
- Clicking menu icon opens sidebar
- Tables should be scrollable horizontally

---

## 🔄 Next Steps After Testing

After you verify these features work:

**Option A:** Report any bugs or issues found

**Option B:** Request to build remaining 6 CRUD pages:
- Fund Managers
- Securities
- Transaction Types
- Transactions
- Prices
- Users

**Option C:** Request specific customizations or features

---

## 📞 Getting Help

If something doesn't work:
1. Check browser console (F12)
2. Check terminal where `npm run dev` is running
3. Check this testing guide
4. Review README.md for setup issues

---

**Testing Status:** Ready to test! 🚀

The application is running at **http://localhost:3000**

Start by logging in with `admin/admin` and testing the Entities and Portfolios pages!
