#!/usr/bin/env bash
# Quick Start Script for AMS PostgreSQL Backend
# Run this to set up the AMS backend in one go

set -e  # Exit on error

echo "════════════════════════════════════════════════════════════════"
echo "  AMS PostgreSQL Backend - Automated Setup"
echo "════════════════════════════════════════════════════════════════"
echo ""

# Color codes
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if PostgreSQL is installed
echo -e "${BLUE}Checking PostgreSQL installation...${NC}"
if ! command -v psql &> /dev/null; then
    echo -e "${RED}❌ PostgreSQL not found. Please install PostgreSQL 12+ first.${NC}"
    exit 1
fi
echo -e "${GREEN}✅ PostgreSQL found${NC}"
echo ""

# Check if Node.js is installed
echo -e "${BLUE}Checking Node.js installation...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js not found. Please install Node.js 16+ first.${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Node.js found ($(node -v))${NC}"
echo ""

# Create database
echo -e "${BLUE}Creating PostgreSQL database...${NC}"
psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'ams'" | grep -q 1 || \
    psql -U postgres -c "CREATE DATABASE ams;" || true
echo -e "${GREEN}✅ Database 'ams' created (or already exists)${NC}"
echo ""

# Load schema
echo -e "${BLUE}Loading database schema...${NC}"
psql -U postgres -d ams -f schema.sql > /dev/null 2>&1
echo -e "${GREEN}✅ Database schema loaded${NC}"
echo ""

# Check for .env file
echo -e "${BLUE}Checking environment configuration...${NC}"
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  .env file not found${NC}"
    cp .env.example .env
    echo -e "${BLUE}📝 Created .env from template${NC}"
    echo -e "${YELLOW}⚠️  IMPORTANT: Edit .env and set your PostgreSQL password!${NC}"
    echo ""
    echo -e "${YELLOW}Run this to edit:${NC}"
    echo -e "    ${BLUE}nano .env${NC}"
    echo ""
    read -p "Have you updated the .env file with your PostgreSQL password? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${RED}Please update .env file first.${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ .env file found${NC}"
fi
echo ""

# Install npm dependencies
echo -e "${BLUE}Installing npm dependencies...${NC}"
npm install > /dev/null 2>&1
echo -e "${GREEN}✅ Dependencies installed${NC}"
echo ""

# Test database connection
echo -e "${BLUE}Testing database connection...${NC}"
if psql -U postgres -d ams -c "SELECT 1;" > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Database connection successful${NC}"
else
    echo -e "${RED}❌ Failed to connect to database. Check your .env file.${NC}"
    exit 1
fi
echo ""

# Show summary
echo "════════════════════════════════════════════════════════════════"
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo "════════════════════════════════════════════════════════════════"
echo ""
echo -e "${BLUE}Next Steps:${NC}"
echo ""
echo "1️⃣  Start the API Server:"
echo -e "   ${BLUE}npm start${NC}"
echo ""
echo "2️⃣  In another terminal, verify it's running:"
echo -e "   ${BLUE}curl http://localhost:3000/api/health${NC}"
echo ""
echo "3️⃣  Update your HTML file (AMS_Phase5A_v5.html):"
echo -e "   - Add script imports in <head> section"
echo -e "   - Update doLogin() function"
echo -e "   - See: ${BLUE}HTML_INTEGRATION_GUIDE.md${NC}"
echo ""
echo "4️⃣  Test Login with:"
echo -e "   Email: ${BLUE}admin@example.com${NC}"
echo -e "   Password: ${BLUE}password123${NC}"
echo ""
echo -e "${YELLOW}Documentation:${NC}"
echo "  • README.md - Quick start"
echo "  • POSTGRESQL_SETUP.md - Detailed setup & troubleshooting"
echo "  • HTML_INTEGRATION_GUIDE.md - How to update HTML"
echo "  • COMPLETION_SUMMARY.md - What's done & what's left"
echo ""
echo "════════════════════════════════════════════════════════════════"
