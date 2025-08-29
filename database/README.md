# Database Setup Guide

## Prerequisites
- PostgreSQL 14+ installed
- Database user with CREATE DATABASE privileges

## Setup Instructions

1. **Create Database**
   ```sql
   CREATE DATABASE forex_cms;
   ```

2. **Connect to Database**
   ```bash
   psql -U postgres -d forex_cms
   ```

3. **Run Schema**
   ```bash
   psql -U postgres -d forex_cms -f schema.sql
   ```

4. **Run Seed Data (optional)**
   ```bash
   psql -U postgres -d forex_cms -f seed.sql
   ```

## Environment Variables
Set these environment variables for database connection:

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=forex_cms
DB_USER=postgres
DB_PASSWORD=your_password
```

## Tables Overview

### Core Tables
- `users` - User authentication and profile data
- `forex_cards` - Forex card information
- `currencies` - Supported currencies
- `card_balances` - Current balance per card per currency
- `transactions` - All transaction records

### Service Tables
- `exchange_rates` - Historical and current exchange rates
- `reconciliation_reports` - Bank reconciliation results
- `user_alerts` - Fraud alerts and notifications
- `reports` - Generated reports metadata

## Backup & Restore

### Backup
```bash
pg_dump -U postgres forex_cms > backup.sql
```

### Restore
```bash
psql -U postgres -d forex_cms < backup.sql
```
