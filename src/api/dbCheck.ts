/**
 * Utility script to check database status and manually populate if needed
 */

import dotenv from 'dotenv';
dotenv.config();

import { createRepository, getDatabaseConfigFromEnv } from '../db/index.js';

async function checkDatabase() {
  const dbConfig = getDatabaseConfigFromEnv();
  
  if (!dbConfig) {
    console.error('❌ Database not configured in .env file');
    process.exit(1);
  }

  console.log('🔍 Checking database status...\n');

  try {
    const repository = createRepository('postgresql', dbConfig);
    const connection = (repository as any).getConnection();
    await connection.connect();

    // Check if table exists
    const tableCheck = await connection.query(
      `SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'hts_records'
      )`
    );

    if (!tableCheck[0]?.exists) {
      console.log('⚠️  Table hts_records does not exist');
      console.log('📝 Initializing schema...');
      await repository.initializeSchema();
      console.log('✅ Schema initialized\n');
    } else {
      console.log('✅ Table hts_records exists\n');
    }

    // Check record count
    const count = await repository.getCount();
    console.log(`📊 Total records in database: ${count}`);

    if (count === 0) {
      console.log('\n⚠️  Database is empty!');
      console.log('💡 To populate the database, run:');
      console.log('   npm start');
      console.log('\nThis will download HTS data and save it to the database.');
    } else {
      // Check chapters
      const chaptersResult = await connection.query(
        `SELECT DISTINCT SUBSTRING(hts_code, 1, 2) as chapter 
         FROM hts_records 
         WHERE hts_code IS NOT NULL 
         AND LENGTH(hts_code) >= 2
         ORDER BY chapter`
      );
      const chapters = chaptersResult.map((r: any) => String(r.chapter || '').trim()).filter((c: string) => c.length > 0);
      
      console.log(`📚 Chapters found: ${chapters.length}`);
      if (chapters.length > 0) {
        console.log(`   First 10 chapters: ${chapters.slice(0, 10).join(', ')}`);
      }

      // Check FTA records
      const ftaResult = await connection.query(
        `SELECT COUNT(*) as count FROM hts_records 
         WHERE column1_special IS NOT NULL 
         AND column1_special != '' 
         AND column1_special ILIKE '%Free%'`
      );
      const ftaCount = parseInt(ftaResult[0]?.count || '0', 10);
      console.log(`🌍 FTA records: ${ftaCount}`);
    }

    await connection.disconnect();
  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

checkDatabase();

