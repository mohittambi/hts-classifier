# Database Layer Documentation

## Overview

The HTS project includes a flexible database abstraction layer that allows you to store HTS data in a SQL database. Currently, PostgreSQL is implemented, but the architecture allows for easy swapping to other SQL databases.

## Architecture

The database layer follows a clean architecture pattern:

```
src/db/
├── interfaces.ts          # Abstract interfaces (database-agnostic)
├── factory.ts             # Factory for creating repository instances
├── index.ts               # Public exports
└── postgres/
    ├── connection.ts      # PostgreSQL connection implementation
    └── repository.ts      # PostgreSQL repository implementation
```

### Key Design Principles

1. **Abstraction**: All database operations go through interfaces, not concrete implementations
2. **Swappable**: Easy to add new database implementations (MySQL, SQLite, etc.)
3. **Type-Safe**: Full TypeScript support with proper types
4. **Transaction Support**: Built-in transaction handling for data integrity

## Database Schema

The schema includes:

- **hts_records** table: Main table storing all HTS data
  - `id`: Primary key (auto-increment)
  - `hts_code`: HTS code (unique, indexed)
  - `description`: Article description
  - `heading`: 4-digit heading
  - `unit_of_qty`: Unit of quantity
  - `rate_for_category`: Rate for category
  - `column1_general`: Column 1 General Rate of Duty
  - `column1_special`: Column 1 Special Rate of Duty
  - `column2`: Column 2 Rate of Duty
  - `created_at`: Record creation timestamp
  - `updated_at`: Record update timestamp

See `schema.sql` for the complete schema including indexes and views.

## Configuration

Database configuration is done via environment variables:

```bash
DB_HOST=localhost
DB_PORT=5432
DB_NAME=hts
DB_USER=postgres
DB_PASSWORD=your_password
DB_SSL=false
DB_CONNECTION_TIMEOUT=10000
DB_CLEAR_ON_REFRESH=false
```

Set these in your `.env` file (see `.env.example`).

## Usage

### Automatic Database Storage

When database environment variables are set, the application automatically:
1. Connects to the database
2. Creates the schema if it doesn't exist
3. Inserts all HTS records
4. Updates existing records (upsert behavior)

```bash
# Set database config in .env, then run:
npm start
```

### Manual Database Operations

You can also use the repository programmatically:

```typescript
import { createRepository, getDatabaseConfigFromEnv } from './db/index.js';

const config = getDatabaseConfigFromEnv();
if (config) {
  const repository = createRepository('postgresql', config);
  
  await repository.initializeSchema();
  await repository.insertChapters(chapters);
  
  // Query operations
  const record = await repository.getByHTSCode('7601.10.30.00');
  const chapterRecords = await repository.getByChapter('76');
  const count = await repository.getCount();
}
```

## Adding New Database Implementations

To add support for another SQL database (e.g., MySQL):

1. **Create a new implementation directory**:
   ```
   src/db/mysql/
   ├── connection.ts
   └── repository.ts
   ```

2. **Implement the interfaces**:
   - `DatabaseConnection` interface
   - `HTSRepository` interface

3. **Update the factory**:
   ```typescript
   // In factory.ts
   case 'mysql':
     return new MySQLHTSRepository(config);
   ```

4. **Update types** if needed:
   - Database-specific configuration types
   - Connection parameters

## Transaction Handling

The repository uses transactions for batch operations to ensure data integrity:

- `insertRecords()`: Uses a transaction for batch inserts
- `insertChapters()`: Uses a transaction for all chapters
- Automatic rollback on errors

## Performance Considerations

- **Connection Pooling**: Uses PostgreSQL connection pooling (max 20 connections)
- **Batch Inserts**: Records are inserted in batches within transactions
- **Indexes**: Key fields (hts_code, heading) are indexed for fast queries
- **Upsert**: Uses `ON CONFLICT` for efficient updates

## Migration Strategy

When switching databases:

1. Export data from current database
2. Update `.env` with new database credentials
3. Run the application - it will create schema and insert data
4. Verify data integrity

## Troubleshooting

### Connection Issues

- Verify database credentials in `.env`
- Check database is running and accessible
- Verify network connectivity
- Check firewall rules

### Schema Issues

- Run `schema.sql` manually if needed
- Check database user has CREATE TABLE permissions
- Verify database exists

### Performance Issues

- Adjust connection pool size in `connection.ts`
- Add additional indexes if needed
- Consider batch size adjustments

## Future Enhancements

Potential improvements:
- [ ] Connection retry logic
- [ ] Query result caching
- [ ] Database migration system
- [ ] Support for MySQL, SQLite
- [ ] Read replicas support
- [ ] Database health checks

