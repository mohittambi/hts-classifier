import axios from "axios";
import fs from "node:fs";
import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";

// Download USITC HTS CSV data and export by chapter
const usitcCsvUrl = "https://www.usitc.gov/sites/default/files/tata/hts/hts_2025_revision_21_csv.csv";

// Unit of quantity code mapping (common codes)
const unitCodeMap = {
  'NO': 'Number',
  'KG': 'Kilogram',
  'M2': 'Square Meter',
  'M3': 'Cubic Meter',
  'L': 'Liter',
  'DOZ': 'Dozen',
  'GR': 'Gram',
  'MT': 'Metric Ton',
  'ST': 'Short Ton',
  'LB': 'Pound',
  'OZ': 'Ounce',
  'YD2': 'Square Yard',
  'YD3': 'Cubic Yard',
  'FT2': 'Square Foot',
  'FT3': 'Cubic Foot',
  'GL': 'Gallon',
  'PR': 'Pair',
  'CT': 'Carat',
  'TU': 'Thousand Units',
  'TU2': 'Thousand Units 2',
  'TU3': 'Thousand Units 3'
};

// Extract chapter from HTS code (first 2 digits)
const extractChapter = (htsCode) => {
  if (!htsCode || htsCode.length < 2) return '';
  return htsCode.substring(0, 2);
};

// Extract heading from HTS code (first 4 digits)
const extractHeading = (htsCode) => {
  if (!htsCode || htsCode.length < 4) return '';
  return htsCode.substring(0, 4);
};

// Escape CSV values
const escapeCSV = (value) => {
  const cellStr = String(value || '');
  if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
    return `"${cellStr.replaceAll('"', '""')}"`;
  }
  return cellStr;
};

// Format unit of quantity
const formatUnitOfQty = (qty1Code, qty2Code) => {
  const unit1 = unitCodeMap[qty1Code] || qty1Code || '';
  const unit2 = unitCodeMap[qty2Code] || qty2Code || '';
  if (unit1 && unit2) {
    return `${unit1}, ${unit2}`;
  }
  return unit1 || unit2 || '';
};

try {
  console.log('Downloading USITC HTS CSV data...');
  const response = await axios.get(usitcCsvUrl, {
    responseType: 'text',
    timeout: 60000 // 60 second timeout
  });

  console.log('Parsing CSV data...');
  const records = parse(response.data, {
    columns: true,
    skip_empty_lines: true,
    relax_column_count: true
  });

  console.log(`Loaded ${records.length} records`);

  // Group records by chapter
  const chapters = {};
  
  for (const record of records) {
    // Get HTS code - try different possible column names
    const htsCode = record['HTS Number'] || record.HTS8 || record.HTS || record.HTS_CODE || '';
    if (!htsCode || htsCode.trim() === '') continue; // Skip empty HTS codes

    const chapter = extractChapter(htsCode);
    if (!chapter) continue;

    if (!chapters[chapter]) {
      chapters[chapter] = [];
    }

    // Extract required fields - using actual USITC CSV column names
    const description = record.Description || record.BRIEF_DESCRIPTION || record.DESCRIPTION || record['Article Description'] || '';
    const heading = extractHeading(htsCode);
    const unitOfQty = record['Unit of Quantity'] || record.UNIT_OF_QUANTITY || '';
    const rateOfDuty = record['General Rate of Duty'] || record.MFN_TEXT_RATE || record.RATE_OF_DUTY || record['Rate of Duty'] || '';
    const specialRate = record['Special Rate of Duty'] || '';
    const column2Rate = record['Column 2 Rate of Duty'] || '';
    const rateForCategory = record['Rate Provision Code'] || record.RATE_PROVISION_CODE || record.RATE_CATEGORY || '';
    // Total rate could be General + Special, or just General if Special is empty
    const totalRate = specialRate ? `${rateOfDuty} / ${specialRate}` : rateOfDuty;

    chapters[chapter].push({
      htsCode,
      description,
      heading,
      unitOfQty,
      rateForCategory,
      totalRate,
      rateOfDuty
    });
  }

  // Create output directory for chapter files
  const outputDir = 'chapters';
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir);
  }

  // Export each chapter to a separate CSV file
  const csvHeaders = [
    'HTS Code',
    'Article Description',
    'Heading',
    'Unit of Qty',
    'Rate for Category',
    'Total Rate',
    'Rate of Duty'
  ];

  let totalExported = 0;
  const chapterNumbers = Object.keys(chapters).sort((a, b) => parseInt(a) - parseInt(b));

  for (const chapter of chapterNumbers) {
    const chapterData = chapters[chapter];
    const filename = `${outputDir}/chapter_${chapter.padStart(2, '0')}.csv`;
    
    const csvRows = chapterData.map(row => [
      row.htsCode || '',
      row.description || '',
      row.heading || '',
      row.unitOfQty || '',
      row.rateForCategory || '',
      row.totalRate || '',
      row.rateOfDuty || ''
    ]);

    const csvContent = stringify([csvHeaders, ...csvRows], {
      header: false,
      quoted: true,
      quoted_empty: false
    });

    fs.writeFileSync(filename, csvContent, 'utf8');
    totalExported += chapterData.length;
    console.log(`Exported Chapter ${chapter}: ${chapterData.length} records -> ${filename}`);
  }

  console.log(`\n✅ Successfully exported ${totalExported} records across ${chapterNumbers.length} chapters`);
  console.log(`📁 Chapter CSV files saved in: ${outputDir}/`);
} catch (error) {
  console.error("Error processing HTS data:", error.message);
  if (error.response) {
    console.error("HTTP Status:", error.response.status);
    console.error("Response:", error.response.data?.substring(0, 500));
  }
  process.exit(1);
}