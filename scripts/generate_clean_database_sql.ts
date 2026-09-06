import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

async function main() {
  console.log('--- Generating Clean database.sql using native mysqldump ---');

  const seedTables = [
    '_migrations',
    'roles',
    'permissions',
    'role_permissions',
    'loyalty_tiers',
    'brands',
    'collections',
    'sports',
    'categories',
    'category_attributes',
    'size_charts',
    'shipping_carriers',
    'payment_methods',
    'site_settings',
    'email_templates',
    'faq_categories',
    'faqs',
    'pages',
    'page_sections',
    'menu_items',
    'stores',
    'store_hours',
    'warehouses',
    'suppliers',
  ].join(' ');

  // 1. Dump DDL of all 110 tables + triggers without data
  console.log('1. Dumping Schema (DDL) and Triggers...');
  const schemaCmd = `docker exec -i toan-store-db mysqldump -u root -pts_root_6e6326365aaa8ec553daf89bd9a1af1dd88318b53a44c95c --no-data --triggers --routines --default-character-set=utf8mb4 toan_store`;
  const schemaSql = execSync(schemaCmd, { maxBuffer: 50 * 1024 * 1024 }).toString('utf8');

  // Clean AUTO_INCREMENT in schemaSql so empty tables start at 1
  // We keep AUTO_INCREMENT on tables that have seed data
  const cleanedSchemaSql = schemaSql.replace(/AUTO_INCREMENT=\d+\s*/g, '');

  // 2. Dump Seeds for master data tables
  console.log('2. Dumping Master Configuration & Lookups Seeds...');
  const seedsCmd = `docker exec -i toan-store-db mysqldump -u root -pts_root_6e6326365aaa8ec553daf89bd9a1af1dd88318b53a44c95c --no-create-info --default-character-set=utf8mb4 toan_store ${seedTables}`;
  const seedsSql = execSync(seedsCmd, { maxBuffer: 50 * 1024 * 1024 }).toString('utf8');

  // 3. Dump only Super Admin (id = 1)
  console.log('3. Dumping Super Admin user (id=1)...');
  const adminCmd = `docker exec -i toan-store-db mysqldump -u root -pts_root_6e6326365aaa8ec553daf89bd9a1af1dd88318b53a44c95c --no-create-info --default-character-set=utf8mb4 toan_store admin_users --where="id=1"`;
  const adminSql = execSync(adminCmd, { maxBuffer: 10 * 1024 * 1024 }).toString('utf8');

  // 4. Combine into final database.sql
  const header = `-- MySQL dump 8.0 (Clean Starter Database for TOAN Store)
-- Generated on ${new Date().toISOString()}
-- Pure UTF-8 without BOM
-- Contains 110 tables, 12 triggers, baseline master configuration seeds, and single Super Admin account.

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+07:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;\n\n`;

  const footer = `\n/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;\n/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;\n/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;\n/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;\n/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;\n/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;\n/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;\n/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;\n\n-- Dump completed on ${new Date().toISOString()}\n`;

  const finalSql = `${header}\n${cleanedSchemaSql}\n\n-- ------------------------------------------------------\n-- SEED DATA\n-- ------------------------------------------------------\n\n${seedsSql}\n\n${adminSql}\n${footer}`;

  const targetPath = path.resolve('database.sql');
  fs.writeFileSync(targetPath, finalSql, { encoding: 'utf8' });

  console.log(`\n[SUCCESS] Clean database.sql generated successfully!`);
  console.log(`File: ${targetPath}`);
  console.log(`Size: ${(fs.statSync(targetPath).size / 1024).toFixed(2)} KB`);
}

main().catch((err) => {
  console.error('Error generating database.sql:', err);
  process.exit(1);
});
