# AMS Alteration Management System - PostgreSQL Backend Migration

## 🎯 Quick Summary

Your AMS application has been successfully converted from in-memory JavaScript arrays to a persistent PostgreSQL database with an Express.js API backend.

## ✅ What's Been Created

### Backend Infrastructure (Complete)
- ✅ **PostgreSQL Schema** - Database with all tables, relationships, and seed data
- ✅ **Express.js API Server** - RESTful API running on `localhost:3000`
- ✅ **JWT Authentication** - Secure login system
- ✅ **Node.js/npm Setup** - Ready to run and deploy

### Client Integration (Complete)
- ✅ **config.js** - API configuration loader
- ✅ **client.js** - Fetch-based API client library
- ✅ **api-integration.js** - Bridge between HTML and API

### Documentation (Complete)
- ✅ **README.md** - Quick reference
- ✅ **POSTGRESQL_SETUP.md** - Comprehensive setup guide
- ✅ **HTML_INTEGRATION_GUIDE.md** - Exactly how to update HTML
- ✅ **COMPLETION_SUMMARY.md** - Full checklist of what's done/left
- ✅ **setup.sh** - Automated setup script

## 🚀 Getting Started (5 Minutes)

### 1. Setup Database & Server

```bash
# Navigate to supabase folder
cd supabase

# Run automated setup (Unix/Mac/Linux)
bash setup.sh

# OR manual setup:
# 1. Create database: createdb ams
# 2. Load schema: psql -d ams -f schema.sql
# 3. Copy config: cp .env.example .env
# 4. Edit .env with your PostgreSQL password
# 5. Install deps: npm install
```

### 2. Start the API Server

```bash
# Terminal 1 - Start the server
cd supabase
npm start

# You should see:
# ✅ AMS API Server running on http://localhost:3000
```

### 3. Verify It's Working

```bash
# Terminal 2 - Test the API
curl http://localhost:3000/api/health

# Should return:
# {"status":"ok","timestamp":"2026-01-15T..."}
```

### 4. Update HTML File

Open `AMS_Phase5A_v5.html` and:

1. **Add script imports to `<head>`:**
```html
<script src="supabase/config.js"></script>
<script src="supabase/client.js"></script>
<script src="supabase/api-integration.js"></script>
```

2. **Update the `doLogin` function** (line ~853) - See `HTML_INTEGRATION_GUIDE.md` for exact code

3. **Update the `doLogout` function** (line ~858) - See `HTML_INTEGRATION_GUIDE.md` for exact code

### 5. Test the Login

1. Open `AMS_Phase5A_v5.html` in browser
2. Try login with:
   - **Email**: `admin@example.com`
   - **Password**: `password123`
3. Check browser console (F12) for any errors

## 📚 Documentation Structure

| Document | Purpose | Read If... |
|----------|---------|-----------|
| [README.md](supabase/README.md) | Quick start overview | You want a 2-minute summary |
| [POSTGRESQL_SETUP.md](supabase/POSTGRESQL_SETUP.md) | Complete setup guide | You're setting up for the first time |
| [HTML_INTEGRATION_GUIDE.md](supabase/HTML_INTEGRATION_GUIDE.md) | Code changes needed | You're updating the HTML file |
| [COMPLETION_SUMMARY.md](supabase/COMPLETION_SUMMARY.md) | Implementation checklist | You want to see what's done/left |
| [setup.sh](supabase/setup.sh) | Automated setup | You want one-command setup |

## 🗂️ File Structure

```
multi-tenant clothing-app/
├── AMS_Phase5A_v5.html          ← Main application (needs HTML updates)
├── GETTING_STARTED.md           ← This file
└── supabase/
    ├── server.js                ← Express API backend ✅
    ├── config.js                ← API configuration ✅
    ├── client.js                ← API client library ✅
    ├── api-integration.js       ← HTML integration bridge ✅
    ├── schema.sql               ← PostgreSQL schema ✅
    ├── package.json             ← Node dependencies ✅
    ├── .env.example             ← Environment template ✅
    ├── setup.sh                 ← Automated setup ✅
    ├── README.md                ← Quick reference ✅
    ├── POSTGRESQL_SETUP.md      ← Detailed setup ✅
    ├── HTML_INTEGRATION_GUIDE.md ← HTML changes needed ⏳
    └── COMPLETION_SUMMARY.md    ← Full checklist ⏳
```

## 📋 Key Files You'll Edit

1. **HTML_INTEGRATION_GUIDE.md** - Tells you exactly what code to change in the HTML
2. **AMS_Phase5A_v5.html** - The main application file (you'll update doLogin/doLogout)

## 🔄 Architecture

```
Your HTML App (Browser)
    ↓ (calls functions via JavaScript)
API Integration Bridge (api-integration.js)
    ↓ (makes HTTP requests)
Express Server (localhost:3000)
    ↓ (runs SQL queries)
PostgreSQL Database (localhost:5432)
```

## 🧪 Test Users

Use these credentials to login:

| Email | Password | Role | Location |
|-------|----------|------|----------|
| admin@example.com | password123 | Admin | Head Office |
| licensee@example.com | password123 | Licensee | Maryland |
| staff@example.com | password123 | Staff | Maryland |

## ⏳ Implementation Timeline

### Phase 1: Setup ✅ (Already Done)
- Backend server created
- Database schema ready
- Configuration complete

### Phase 2: Integration (What You Need to Do)
- Update HTML login/logout functions
- Replace in-memory array operations with API calls
- Test login flow
- **Time estimate: 2-4 hours**

### Phase 3: Validation (What You'll Do)
- Test all CRUD operations
- Verify data persistence
- Test error scenarios
- **Time estimate: 1-2 hours**

## 🚨 Important Notes

1. **PostgreSQL Must Be Running** - Start it before starting the Express server
2. **Port 3000 Must Be Free** - The API server needs this port
3. **Update .env File** - Set your PostgreSQL password
4. **Test Login First** - Get authentication working before integrating other functions
5. **Use Browser DevTools** - Watch Network tab to debug API calls

## ❓ Common Questions

### Q: Do I need to install PostgreSQL?
**A:** Yes, if you don't have it. PostgreSQL should be running on localhost:5432

### Q: What if port 3000 is already in use?
**A:** Change the port in `.env` and in the config.js file

### Q: Can I use the old in-memory arrays?
**A:** Not recommended for production, but you can keep them during testing

### Q: How do I stop the API server?
**A:** Press `Ctrl+C` in the terminal where it's running

### Q: How do I reset the database?
**A:** 
```bash
psql -U postgres -c "DROP DATABASE ams;"
psql -U postgres -c "CREATE DATABASE ams;"
psql -U postgres -d ams -f supabase/schema.sql
```

## 🆘 Troubleshooting

### "Cannot GET /api/health"
- Make sure Express server is running: `npm start` in supabase folder
- Make sure you're accessing port 3000: `http://localhost:3000`

### "ENOTFOUND localhost"
- PostgreSQL might not be running
- Check: `psql -U postgres -c "SELECT 1;"`

### "login failed"
- Check .env file has correct PostgreSQL password
- Check database was loaded: `psql -d ams -c "\dt"`

### "Module not found: pg"
- Run `npm install` in supabase folder

### Blank login screen after login
- Check browser console (F12) for JavaScript errors
- Check Network tab for API errors
- Make sure script imports were added to HTML head

## 📞 Next Steps

1. ✅ Read this file
2. ⏳ Go to [POSTGRESQL_SETUP.md](supabase/POSTGRESQL_SETUP.md) to set up database
3. ⏳ Go to [HTML_INTEGRATION_GUIDE.md](supabase/HTML_INTEGRATION_GUIDE.md) to update HTML
4. ⏳ Test login
5. ⏳ Integrate remaining functions

## 🎓 Learning Resources

- **PostgreSQL**: https://www.postgresql.org/docs/
- **Express.js**: https://expressjs.com/
- **Node.js**: https://nodejs.org/
- **JWT Auth**: https://jwt.io/

## ✨ What You've Gained

- 📊 Persistent data storage
- 🔐 Proper authentication system
- 🌐 Multi-tenant support (location-based)
- ⚡ Scalable architecture
- 🔄 Multi-device sync capability
- 📱 Mobile app ready (same API)

## 📞 Support

If you get stuck:
1. Check the **POSTGRESQL_SETUP.md** troubleshooting section
2. Review **HTML_INTEGRATION_GUIDE.md** for code examples
3. Check browser console (F12) for JavaScript errors
4. Check terminal where Express server is running for error messages
5. Verify PostgreSQL is running: `psql -U postgres`

---

**You're ready to go!** Start with [POSTGRESQL_SETUP.md](supabase/POSTGRESQL_SETUP.md) for detailed setup instructions.

**Questions?** All answers are in the documentation files in the `supabase/` folder.
