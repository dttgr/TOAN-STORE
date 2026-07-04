-- MySQL dump 10.13  Distrib 8.0.46, for Linux (x86_64)
--
-- Host: localhost    Database: toan_store
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `_migrations`
--

DROP TABLE IF EXISTS `_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `_migrations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `executed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=56 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_migrations`
--

LOCK TABLES `_migrations` WRITE;
/*!40000 ALTER TABLE `_migrations` DISABLE KEYS */;
INSERT INTO `_migrations` VALUES (1,'001_baseline.sql','2026-02-13 07:03:50'),(2,'002_create_warehouses_table.sql','2026-02-13 07:06:12'),(3,'003_add_inventory_column.sql','2026-02-13 07:08:54'),(4,'004_update_inventory_data.sql','2026-02-13 07:08:54'),(5,'003_skip.sql','2026-02-13 07:10:57'),(6,'0000_reflective_lady_vermin.sql','2026-02-15 12:20:10'),(7,'0001_reflective_iceman.sql','2026-02-15 12:20:10'),(8,'2026_03_06_1001_phase_1_low_risk.sql','2026-03-06 06:43:13'),(9,'2026_03_06_1002_phase_2_auth_support.sql','2026-03-06 07:02:00'),(10,'2026_03_06_1003_phase_3_high_risk.sql','2026-03-06 07:04:13'),(11,'2026_03_06_1004_phase_4_cleanup.sql','2026-03-06 10:02:47'),(12,'2026_03_06_1005_final_optimization_and_seed.sql','2026-03-06 13:42:19'),(13,'004_b_fix_warehouse_type.sql','2026-03-08 01:15:11'),(14,'005_add_inventory_fk.sql','2026-03-08 01:15:11'),(15,'006_create_system_logs.sql','2026-03-08 01:15:11'),(16,'2026_02_14_ai_embeddings.sql','2026-03-08 01:15:11'),(17,'2026_02_14_tier_vouchers.sql','2026-03-08 01:15:11'),(18,'2026_03_06_1005_phase_5_and_6.sql','2026-03-08 01:16:57'),(19,'2026_03_06_1005_phase_5_optimization.sql','2026-03-08 01:17:35'),(26,'2026_03_08_1101_step1_cleanup.sql','2026-03-08 01:47:06'),(27,'2026_03_08_1102_step2_constraints.sql','2026-03-08 01:47:07'),(28,'2026_03_08_1103_step3_orders_pricing.sql','2026-03-08 01:47:07'),(29,'2026_03_08_1104_step4_giftcard_security.sql','2026-03-08 01:47:08'),(30,'2026_03_08_1105_step5_infra_performance.sql','2026-03-08 01:47:08'),(33,'2026_03_08_1106_step6_deep_cleanup.sql','2026-03-08 02:43:03'),(34,'2026_03_08_1107_step7_soft_delete_parity.sql','2026-03-08 02:43:03'),(35,'2026_03_08_1108_step10_audit_hardening.sql','2026-03-08 03:15:30'),(36,'2026_03_08_1200_step11_audit_refinement.sql','2026-03-08 06:16:40'),(37,'2026_03_08_1315_step12_final_optimization.sql','2026-03-08 06:16:41'),(38,'2026_03_08_1400_step13_security_and_normalization.sql','2026-03-08 06:54:04'),(39,'2026_03_08_1430_step14_final_normalization_cleanup.sql','2026-03-08 07:34:54'),(40,'2026_03_08_2000_step15_advanced_audit_fixes.sql','2026-03-08 12:49:27'),(41,'2026_03_09_1100_phase17_logic_hardening.sql','2026-03-09 05:42:29'),(42,'2026_03_08_2100_step16_deep_audit_fixes.sql','2026-03-10 11:34:32'),(43,'2026_03_08_2300_step17_final_hardening.sql','2026-03-10 11:48:19'),(44,'2026_03_09_0000_phase15_full_fix.sql','2026-03-10 11:59:37'),(45,'2026_03_09_1000_phase16_audit_fixes.sql','2026-03-10 11:59:37'),(46,'2026_03_09_1200_phase17_email_hardening.sql','2026-03-10 11:59:37'),(47,'2026_03_12_2000_maintenance_performance.sql','2026-03-12 07:51:30'),(48,'2026_03_17_2001_admin_security_baseline.sql','2026-03-17 15:16:40'),(49,'2026_03_18_1040_gift_card_encryption.sql','2026-03-18 03:36:17'),(50,'2026_04_10_page_sections.sql','2026-04-10 10:20:16'),(51,'2026_05_27_0000_create_sepay_transactions.sql','2026-06-19 11:09:41'),(52,'2026_05_30_0000_add_abandoned_email_sent_to_carts.sql','2026-06-19 11:09:41'),(53,'2026_06_13_0000_admin_token_version.sql','2026-06-19 11:09:41'),(54,'2026_06_13_0010_runtime_schema_alignment.sql','2026-06-19 11:09:42'),(55,'2026_06_19_0000_create_external_api_keys.sql','2026-06-19 11:09:42');
/*!40000 ALTER TABLE `_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin_activity_logs`
--

DROP TABLE IF EXISTS `admin_activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_activity_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `admin_user_id` bigint unsigned NOT NULL,
  `action` varchar(255) NOT NULL,
  `entity_type` varchar(100) DEFAULT NULL,
  `entity_id` bigint unsigned DEFAULT NULL,
  `old_values` json DEFAULT NULL,
  `new_values` json DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_admin_user` (`admin_user_id`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_entity_created` (`entity_type`,`entity_id`,`created_at` DESC),
  KEY `idx_action_created` (`action`,`created_at` DESC),
  CONSTRAINT `admin_activity_logs_ibfk_1` FOREIGN KEY (`admin_user_id`) REFERENCES `admin_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=229 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_activity_logs`
--

LOCK TABLES `admin_activity_logs` WRITE;
/*!40000 ALTER TABLE `admin_activity_logs` DISABLE KEYS */;
INSERT INTO `admin_activity_logs` VALUES (1,1,'TOGGLE_PRODUCT_STATUS','products',4,'{\"isActive\": true}','{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 08:38:02'),(2,1,'TOGGLE_PRODUCT_STATUS','products',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 08:38:03'),(3,1,'TOGGLE_PRODUCT_STATUS','products',4,'{\"isActive\": true}','{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 08:38:04'),(4,1,'TOGGLE_PRODUCT_STATUS','products',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 08:38:06'),(5,1,'RUN_AUTOMATION_TASKS','automation',NULL,NULL,'{\"logs_cleaned\": 0, \"points_cleaned\": 0, \"orders_cancelled\": 0, \"daily_report_sent\": false, \"reservations_cleaned\": 0, \"birthday_vouchers_sent\": 0, \"abandoned_carts_processed\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 08:40:07'),(6,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"day\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 08:40:15'),(7,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"day\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 08:40:19'),(8,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"week\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 08:40:25'),(9,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"month\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 08:40:25'),(10,1,'CREATE_GIFT_CARD','gift_cards',NULL,NULL,'{\"card_last4\": \"5363\", \"initial_balance\": 1000000}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 08:43:08'),(11,1,'UPLOAD_MEDIA','media',2,NULL,'{\"folder\": \"banners\", \"fileName\": \"ceo.jpg\", \"fileSize\": 93010, \"mimeType\": \"image/jpeg\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 09:23:39'),(12,1,'DELETE_MEDIA','media',1,NULL,NULL,'172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 09:23:50'),(13,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"day\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 09:37:45'),(14,1,'create_shipment','shipments',3,'{\"items\": [{\"quantity\": 1, \"orderItemId\": 1}], \"orderId\": 1}','{}','system',NULL,'2026-06-19 09:38:44'),(15,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"day\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 09:43:39'),(16,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"day\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 09:43:41'),(17,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"day\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:03:03'),(18,1,'CREATE_VOUCHER','vouchers',1,NULL,'{\"code\": \"DANGTHANHTOAN\", \"value\": 100000}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:07:49'),(19,1,'UPDATE_ORDER_STATUS','order',1,'{\"oldStatus\": \"pending\"}','{\"status\": \"payment_received\", \"orderNumber\": \"NK1781574192081_BE714C\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:09:38'),(20,1,'UPDATE_ORDER_STATUS','order',1,'{\"oldStatus\": \"payment_received\"}','{\"status\": \"processing\", \"orderNumber\": \"NK1781574192081_BE714C\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:09:45'),(21,1,'UPDATE_ORDER_STATUS','order',1,'{\"oldStatus\": \"processing\"}','{\"status\": \"shipped\", \"orderNumber\": \"NK1781574192081_BE714C\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:09:49'),(22,1,'UPDATE_ORDER_STATUS','order',1,'{\"oldStatus\": \"shipped\"}','{\"status\": \"delivered\", \"orderNumber\": \"NK1781574192081_BE714C\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:09:51'),(23,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"day\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:10:22'),(24,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"day\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:10:29'),(25,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:10:31'),(26,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:10:37'),(27,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"day\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:13:30'),(28,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:13:33'),(29,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:13:38'),(30,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-19\", \"groupBy\": \"day\", \"startDate\": \"2026-05-20\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 11:56:37'),(31,1,'CREATE_EXTERNAL_API_KEY','external_api_keys',1,NULL,'{\"name\": \"1\", \"scopes\": [\"read:products\", \"write:products\", \"read:orders\", \"write:orders\", \"read:inventory\"], \"expiresAt\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:00:06'),(32,1,'REVOKE_EXTERNAL_API_KEY','external_api_keys',1,'{\"name\": \"1\", \"status\": \"active\"}','{\"status\": \"revoked\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:00:47'),(33,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:01'),(34,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:02'),(35,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:05'),(36,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:06'),(37,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:07'),(38,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:07'),(39,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:22'),(40,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:22'),(41,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:22'),(42,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:23'),(43,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:23'),(44,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:23'),(45,1,'TOGGLE_CATEGORY_STATUS','categories',4,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:23'),(46,1,'TOGGLE_CATEGORY_STATUS','categories',6,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:33'),(47,1,'TOGGLE_CATEGORY_STATUS','categories',6,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:05:53'),(48,1,'TOGGLE_CATEGORY_STATUS','categories',1,'{\"isActive\": true}','{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:17:48'),(49,1,'TOGGLE_CATEGORY_STATUS','categories',1,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:17:50'),(50,1,'TOGGLE_CATEGORY_STATUS','categories',1,'{\"isActive\": true}','{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:17:51'),(51,1,'TOGGLE_CATEGORY_STATUS','categories',1,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:17:52'),(52,1,'UPDATE_ORDER_STATUS','order',2,'{\"oldStatus\": \"pending_payment_confirmation\"}','{\"status\": \"payment_received\", \"orderNumber\": \"NK1781591888561_E1B80B\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:30:26'),(53,1,'UPDATE_ORDER_STATUS','order',2,'{\"oldStatus\": \"payment_received\"}','{\"status\": \"processing\", \"orderNumber\": \"NK1781591888561_E1B80B\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 12:30:30'),(54,1,'create_shipment','shipments',4,'{\"items\": [{\"quantity\": 1, \"orderItemId\": 2}], \"orderId\": 2}','{}','system',NULL,'2026-06-19 12:30:44'),(55,1,'UPDATE_ROLE','roles',3,'{\"id\": 3, \"name\": \"admin\", \"createdAt\": \"2025-12-06T14:11:35.000Z\", \"description\": \"Administrator with full access\", \"permissionIds\": [1, 2, 3, 4, 5, 6]}','{\"name\": \"admin\", \"description\": \"Administrator with full access\", \"permissionIds\": [1, 2, 3, 4, 5, 6, 7, 10, 11, 8, 9, 12, 13]}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 15:38:42'),(56,1,'RUN_AUTOMATION_TASKS','automation',NULL,NULL,'{\"logs_cleaned\": 0, \"points_cleaned\": 0, \"orders_cancelled\": 0, \"daily_report_sent\": false, \"reservations_cleaned\": 0, \"birthday_vouchers_sent\": 0, \"abandoned_carts_processed\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 15:40:34'),(57,1,'PATCH_USER','users',1,NULL,'{\"is_banned\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 15:51:03'),(58,1,'PATCH_USER','users',1,NULL,'{\"is_banned\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 15:51:07'),(59,1,'ENABLE_2FA','admin_auth',1,'{\"twoFactorEnabled\": 0}','{\"twoFactorEnabled\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-19 15:54:37'),(60,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 02:08:42'),(61,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 02:08:46'),(62,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 02:10:43'),(63,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 02:10:45'),(64,1,'CREATE_NEWS','news',4,NULL,'{\"slug\": \"test\", \"title\": \"test\", \"category\": \"Sản Phẩm\", \"is_published\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 08:38:24'),(65,1,'TOGGLE_NEWS_STATUS','news',4,'{\"isPublished\": true}','{\"isPublished\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 08:38:27'),(66,1,'TOGGLE_NEWS_STATUS','news',4,'{\"isPublished\": false}','{\"isPublished\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 08:38:28'),(67,1,'UPDATE_NEWS','news',4,NULL,'{\"slug\": \"test\", \"title\": \"test\", \"category\": \"Sản Phẩm\", \"is_published\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 08:39:04'),(68,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 08:42:53'),(69,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 08:42:55'),(70,1,'UPDATE_BANNER','banners',2,'{\"id\": 2, \"title\": \"Giảm giá đến 50%\", \"endDate\": \"2027-03-13T01:56:01.000Z\", \"linkUrl\": \"/categories\", \"imageUrl\": \"https://static.nike.com/a/images/f_auto/dpr_1.0,cs_srgb/w_1423,c_limit/23d36c28-01e7-484d-a5d0-cf36209ccdfb/nike-just-do-it.jpg\", \"isActive\": 1, \"linkText\": \"Xem Ngay\", \"position\": \"homepage\", \"createdAt\": \"2025-12-09T06:03:21.000Z\", \"startDate\": \"2025-12-09T06:03:21.000Z\", \"updatedAt\": \"2026-03-25T00:59:17.000Z\", \"clickCount\": 0, \"description\": \"Flash Sale cuối năm - Ưu đãi cực lớn cho các sản phẩm chọn lọc\", \"displayOrder\": 2, \"mobileImageUrl\": null, \"impressionCount\": 200}','{\"title\": \"Giảm giá đến 50%\", \"endDate\": \"2027-03-13T01:56:01.000Z\", \"linkUrl\": \"http://localhost:3000/categories\", \"imageUrl\": \"https://www.nike.com/vn/w/womens-summer-essentials-air-rift-56wtbz5e1x6z6pei9\", \"isActive\": 1, \"linkText\": \"Xem Ngay\", \"position\": \"homepage\", \"startDate\": \"2025-12-09T06:03:21.000Z\", \"description\": \"Flash Sale cuối năm - Ưu đãi cực lớn cho các sản phẩm chọn lọc\", \"displayOrder\": \"2\", \"mobileImageUrl\": \"\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 08:44:59'),(71,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:01:32'),(72,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:01:35'),(73,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:05:21'),(74,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:05:31'),(75,1,'VIEW_CUSTOMER_NOTES','users',1,NULL,NULL,'172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:11:34'),(76,1,'VIEW_CUSTOMER_NOTES','users',1,NULL,NULL,'172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:11:37'),(77,1,'VIEW_CUSTOMER_NOTES','users',1,NULL,NULL,'172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:27:33'),(78,1,'SUPPORT_ASSIGN_CHAT','support_chats',3,'{}','{\"assignedAdminId\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:37:17'),(79,1,'SUPPORT_SEND_MESSAGE','support_chats',3,NULL,'{\"hasImage\": false, \"messageId\": 4}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:37:20'),(80,1,'VIEW_CUSTOMER_NOTES','users',1,NULL,NULL,'172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:37:46'),(81,1,'VIEW_CUSTOMER_NOTES','users',1,NULL,NULL,'172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:38:02'),(82,1,'SUPPORT_ASSIGN_CHAT','support_chats',2,'{}','{\"assignedAdminId\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:38:04'),(83,1,'SUPPORT_RESOLVE_CHAT','support_chats',2,'{\"previousStatus\": \"active\"}','{\"status\": \"resolved\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:38:05'),(84,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:12'),(85,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:13'),(86,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:14'),(87,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:18'),(88,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:19'),(89,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:20'),(90,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:20'),(91,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:20'),(92,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:20'),(93,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:20'),(94,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:21'),(95,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:21'),(96,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:21'),(97,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:21'),(98,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:21'),(99,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"week\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:23'),(100,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"month\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 09:39:24'),(101,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:23:48'),(102,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:23:50'),(103,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:22'),(104,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:22'),(105,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:23'),(106,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:25'),(107,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:26'),(108,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:27'),(109,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:33'),(110,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:34'),(111,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:34'),(112,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:34'),(113,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:35'),(114,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:35'),(115,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:35'),(116,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:24:57'),(117,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:25:58'),(118,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:26:10'),(119,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:26:14'),(120,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:26:17'),(121,1,'VIEW_FINANCIAL_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"groupBy\": \"day\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:26:34'),(122,1,'VIEW_AUDIT_REPORT','reports',NULL,NULL,'{\"endDate\": \"2026-06-20\", \"startDate\": \"2026-05-21\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 10:26:37'),(123,1,'UPDATE_BANNER','banners',2,'{\"id\": 2, \"title\": \"Giảm giá đến 50%\", \"endDate\": \"2027-03-13T01:56:01.000Z\", \"linkUrl\": \"http://localhost:3000/categories\", \"imageUrl\": \"https://www.nike.com/vn/w/womens-summer-essentials-air-rift-56wtbz5e1x6z6pei9\", \"isActive\": 1, \"linkText\": \"Xem Ngay\", \"position\": \"homepage\", \"createdAt\": \"2025-12-09T06:03:21.000Z\", \"startDate\": \"2025-12-09T06:03:21.000Z\", \"updatedAt\": \"2026-06-20T08:44:59.000Z\", \"clickCount\": 0, \"description\": \"Flash Sale cuối năm - Ưu đãi cực lớn cho các sản phẩm chọn lọc\", \"displayOrder\": 2, \"mobileImageUrl\": \"\", \"impressionCount\": 200}','{\"title\": \"Giảm giá đến 50%\", \"endDate\": \"2027-03-13T01:56:01.000Z\", \"linkUrl\": \"http://localhost:3000/categories\", \"imageUrl\": \"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTTvk2MsbYB0OLCTQOTSkgDkLATjMyyBTeuusk4HIcNYw&s=10\", \"isActive\": 1, \"linkText\": \"Xem Ngay\", \"position\": \"homepage\", \"startDate\": \"2025-12-09T06:03:21.000Z\", \"description\": \"Flash Sale cuối năm - Ưu đãi cực lớn cho các sản phẩm chọn lọc\", \"displayOrder\": \"2\", \"mobileImageUrl\": \"\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 12:51:14'),(124,1,'UPDATE_BANNER','banners',3,'{\"id\": 3, \"title\": \"TOAN Store Pro Training\", \"endDate\": \"2027-03-13T01:56:01.000Z\", \"linkUrl\": \"/clothing\", \"imageUrl\": \"https://static.nike.com/a/images/f_auto/dpr_1.0,cs_srgb/w_1423,c_limit/fb3a98c1-d98e-44b0-96d4-9c9fe5a1f4e0/nike-just-do-it.jpg\", \"isActive\": 1, \"linkText\": \"Khám Phá\", \"position\": \"homepage\", \"createdAt\": \"2025-12-09T06:03:21.000Z\", \"startDate\": \"2025-12-09T06:03:21.000Z\", \"updatedAt\": \"2026-03-25T00:59:17.000Z\", \"clickCount\": 9, \"description\": \"Trang bị cho tập luyện với dòng sản phẩm TOAN Store Pro\", \"displayOrder\": 3, \"mobileImageUrl\": null, \"impressionCount\": 884}','{\"title\": \"TOAN Pro Training\", \"endDate\": \"2027-03-13T01:56:01.000Z\", \"linkUrl\": \"http://localhost:3000/clothing\", \"imageUrl\": \"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQpz-vg2UZahLCFJOL9CSczVhz6rfJqUyBAFUcs3DxBEg&s=10\", \"isActive\": 1, \"linkText\": \"Khám Phá\", \"position\": \"homepage\", \"startDate\": \"2025-12-09T06:03:21.000Z\", \"description\": \"Trang bị cho tập luyện với dòng sản phẩm TOAN Store Pro\", \"displayOrder\": \"3\", \"mobileImageUrl\": \"\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 12:53:53'),(125,1,'UPDATE_PAGE_SECTION','page_sections',8,NULL,'{\"icon\": \"Footprints\", \"title\": \"Shoes\", \"linkUrl\": \"/categories?gender=men&category=shoes\", \"imageUrl\": \"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS9G9dQhScNSKbfNf4pg7KQdXTt-6sxms_pvnBBilxfCw&s=10\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"men\", \"subtitle\": null, \"badgeText\": \"200+\", \"sectionType\": \"category_card\", \"displayOrder\": 1, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 12:56:26'),(126,1,'TOGGLE_NEWS_STATUS','news',4,'{\"isPublished\": true}','{\"isPublished\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 13:09:39'),(127,1,'TOGGLE_NEWS_STATUS','news',4,'{\"isPublished\": false}','{\"isPublished\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 13:09:43'),(128,1,'update_flash_sale','flash_sales',12,NULL,'{\"name\": \"Flash Sale Hôm Nay\", \"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 13:50:06'),(129,1,'UPDATE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"name\": \"test\", \"categoryId\": \"\", \"discountPercentage\": 10}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:07:05'),(130,1,'UPDATE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"name\": \"test\", \"categoryId\": \"\", \"discountPercentage\": 10}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:07:19'),(131,1,'UPDATE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"name\": \"test\", \"categoryId\": \"\", \"discountPercentage\": 80}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:09:31'),(132,1,'TOGGLE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:10:44'),(133,1,'TOGGLE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:10:46'),(134,1,'TOGGLE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:10:47'),(135,1,'TOGGLE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:10:48'),(136,1,'TOGGLE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:11:00'),(137,1,'TOGGLE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:11:09'),(138,1,'PATCH_USER','users',1,NULL,'{\"is_banned\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:11:19'),(139,1,'PATCH_USER','users',1,NULL,'{\"is_banned\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:11:22'),(140,1,'TOGGLE_PRODUCT_STATUS','products',7,'{\"isActive\": true}','{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:11:27'),(141,1,'TOGGLE_PRODUCT_STATUS','products',7,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:11:28'),(142,1,'TOGGLE_CATEGORY_STATUS','categories',1,'{\"isActive\": true}','{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:11:34'),(143,1,'TOGGLE_CATEGORY_STATUS','categories',1,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:11:35'),(144,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 0, \"twoFactorEnabled\": 0}','{\"is_active\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:12:41'),(145,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 1, \"twoFactorEnabled\": 0}','{\"is_active\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:12:41'),(146,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 1, \"twoFactorEnabled\": 0}','{\"is_active\": false}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:12:42'),(147,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 0, \"twoFactorEnabled\": 0}','{\"two_factor_enabled\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:12:45'),(148,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 0, \"twoFactorEnabled\": 1}','{\"two_factor_enabled\": false}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:12:46'),(149,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 0, \"twoFactorEnabled\": 0}','{\"two_factor_enabled\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:12:47'),(150,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 0, \"twoFactorEnabled\": 1}','{\"two_factor_enabled\": false}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:12:48'),(151,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 0, \"twoFactorEnabled\": 0}','{\"is_active\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:17:12'),(152,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 1, \"twoFactorEnabled\": 0}','{\"is_active\": false}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:17:13'),(153,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 0, \"twoFactorEnabled\": 0}','{\"is_active\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:17:13'),(154,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 1, \"twoFactorEnabled\": 0}','{\"is_active\": false}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:17:21'),(155,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 0, \"twoFactorEnabled\": 0}','{\"is_active\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:17:21'),(156,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 1, \"twoFactorEnabled\": 0}','{\"is_active\": false}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:17:22'),(157,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 0, \"twoFactorEnabled\": 0}','{\"is_active\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:17:22'),(158,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 1, \"twoFactorEnabled\": 0}','{\"is_active\": false}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:17:28'),(159,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 0, \"twoFactorEnabled\": 0}','{\"is_active\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 14:17:29'),(160,1,'PATCH_USER','users',1,NULL,'{\"is_banned\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 23:50:04'),(161,1,'PATCH_USER','users',1,NULL,'{\"is_banned\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-20 23:50:07'),(162,1,'update_flash_sale','flash_sales',12,NULL,'{\"name\": \"Flash Sale Hôm Nay\", \"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:18:51'),(163,1,'update_flash_sale','flash_sales',12,NULL,'{\"name\": \"Flash Sale Hôm Nay\", \"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:20:22'),(164,1,'update_flash_sale','flash_sales',12,NULL,'{\"name\": \"Flash Sale Hôm Nay\", \"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:22:32'),(165,1,'update_flash_sale','flash_sales',12,NULL,'{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:22:38'),(166,1,'update_flash_sale','flash_sales',12,NULL,'{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:22:40'),(167,1,'update_flash_sale','flash_sales',12,NULL,'{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:22:44'),(168,1,'update_flash_sale','flash_sales',12,NULL,'{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:23:00'),(169,1,'update_flash_sale','flash_sales',12,NULL,'{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:23:35'),(170,1,'update_flash_sale','flash_sales',12,NULL,'{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:23:36'),(171,1,'UPLOAD_MEDIA','media',3,NULL,'{\"folder\": \"products\", \"fileName\": \"gplx.jpg\", \"fileSize\": 782172, \"mimeType\": \"image/jpeg\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:27:30'),(172,1,'CREATE_PRODUCT','products',22,NULL,'{\"sku\": \"NT-001\", \"name\": \"Nike Terra Manta Suede\", \"is_active\": 1, \"price_cache\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 03:30:20'),(173,1,'TOGGLE_PRODUCT_STATUS','products',22,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 07:15:16'),(174,1,'UPDATE_PRODUCT','products',22,'{\"id\": 22, \"sku\": \"NT-001\", \"name\": \"Nike Terra Manta Suede\", \"slug\": \"nike-terra-manta-suede\", \"brandId\": 1, \"sportId\": null, \"isActive\": 1, \"costPrice\": \"0.00\", \"createdAt\": \"2026-06-21T03:30:20.000Z\", \"deletedAt\": null, \"metaTitle\": null, \"msrpPrice\": null, \"saleCount\": 0, \"updatedAt\": \"2026-06-21T07:15:16.000Z\", \"viewCount\": 0, \"categoryId\": 1, \"isFeatured\": 0, \"priceCache\": \"0.00\", \"description\": \"\", \"collectionId\": null, \"isNewArrival\": 0, \"metaDescription\": null, \"shortDescription\": \"\"}','{\"sku\": \"NT-001\", \"name\": \"Nike Terra Manta Suede\", \"brandId\": 1, \"isActive\": 0, \"image_url\": \"https://res.cloudinary.com/dbhfn2hqs/image/upload/v1781861016/toan-store/banners/ym4qw4iz88rigl4qkz05.jpg\", \"msrpPrice\": \"99999.99\", \"updatedAt\": \"2026-06-21T07:34:51.374Z\", \"categoryId\": 1, \"priceCache\": \"90000\", \"description\": \"\", \"isNewArrival\": 0, \"gallery_images\": []}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 07:34:51'),(175,1,'TOGGLE_PRODUCT_STATUS','products',22,'{\"isActive\": false}','{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 09:20:13'),(176,1,'update_flash_sale','flash_sales',12,NULL,'{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 09:20:51'),(177,1,'TOGGLE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 09:21:13'),(178,1,'TOGGLE_BULK_DISCOUNT','bulk_discounts',2,NULL,'{\"isActive\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 09:34:54'),(179,1,'UPDATE_PAGE_SECTION','page_sections',9,NULL,'{\"icon\": \"Shirt\", \"title\": \"Clothing\", \"linkUrl\": \"/categories?gender=men&category=clothing\", \"imageUrl\": \"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTXUASnn7F8H-I4KrhWAmRYK7h_unu_LoQQcMlTyRt1RtjmYQnBNIXDYTg&s=10\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"men\", \"subtitle\": null, \"badgeText\": \"150+\", \"sectionType\": \"category_card\", \"displayOrder\": 2, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:12:06'),(180,1,'UPDATE_PAGE_SECTION','page_sections',10,NULL,'{\"icon\": \"Backpack\", \"title\": \"Accessories\", \"linkUrl\": \"/categories?gender=men&category=accessories\", \"imageUrl\": \"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQh6M9G6sLyRdVQ77F4kUf9jSN38PNxlTbeE4xlcBuJSg&s=10\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"men\", \"subtitle\": null, \"badgeText\": \"80+\", \"sectionType\": \"category_card\", \"displayOrder\": 3, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:12:33'),(181,1,'UPDATE_PAGE_SECTION','page_sections',11,NULL,'{\"icon\": \"Dumbbell\", \"title\": \"Training\", \"linkUrl\": \"/categories?sport=training\", \"imageUrl\": \"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSdfVAv-cv3wBLf0GyOC7Fb8OHRu0vfO-kn4JSp6GfuQA&s=10\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"men\", \"subtitle\": null, \"badgeText\": \"90+\", \"sectionType\": \"category_card\", \"displayOrder\": 4, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:12:58'),(182,1,'UPDATE_PAGE_SECTION','page_sections',12,NULL,'{\"icon\": \"Trophy\", \"title\": \"Basketball\", \"linkUrl\": \"/categories?sport=basketball\", \"imageUrl\": \"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSSW5VSMopdt7IhNIwYPVfzLN7_Pg-zkHyFKwW5mYWFIg&s=10\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"men\", \"subtitle\": null, \"badgeText\": \"60+\", \"sectionType\": \"category_card\", \"displayOrder\": 5, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:13:31'),(183,1,'UPDATE_PAGE_SECTION','page_sections',13,NULL,'{\"icon\": \"Timer\", \"title\": \"Running\", \"linkUrl\": \"/categories?sport=running\", \"imageUrl\": \"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTLVse9A-1Bj3toGKhpMOY9IKZbZUpukhJ313bW2ALAkQ&s=10\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"men\", \"subtitle\": null, \"badgeText\": \"75+\", \"sectionType\": \"category_card\", \"displayOrder\": 6, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:13:55'),(184,1,'UPDATE_PAGE_SECTION','page_sections',35,NULL,'{\"icon\": \"Footprints\", \"title\": \"Giày\", \"linkUrl\": \"/categories?gender=kids&category=shoes\", \"imageUrl\": \"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTdkWY9RYVzuiRnsdwZwAuDESYlYm9gGUE1i7snJjH9Gg&s=10\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"kids\", \"subtitle\": null, \"badgeText\": \"100+\", \"sectionType\": \"category_card\", \"displayOrder\": 1, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:15:02'),(185,1,'UPDATE_PAGE_SECTION','page_sections',36,NULL,'{\"icon\": \"Shirt\", \"title\": \"Quần áo\", \"linkUrl\": \"/categories?gender=kids&category=clothing\", \"imageUrl\": \"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSxpz1OBCbujYPVa0-_1B7tv_MieEgJ59c4WIQbZphgLA&s=10\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"kids\", \"subtitle\": null, \"badgeText\": \"80+\", \"sectionType\": \"category_card\", \"displayOrder\": 2, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:16:09'),(186,1,'UPDATE_PAGE_SECTION','page_sections',37,NULL,'{\"icon\": \"Backpack\", \"title\": \"Phụ kiện\", \"linkUrl\": \"/categories?gender=kids&category=accessories\", \"imageUrl\": \"https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/77f1ddd9-04c1-40a9-baf6-3bd6d014c594/Y+NK+CLASSIC+BKPK.png\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"kids\", \"subtitle\": null, \"badgeText\": \"40+\", \"sectionType\": \"category_card\", \"displayOrder\": 3, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:17:37'),(187,1,'UPDATE_PAGE_SECTION','page_sections',38,NULL,'{\"icon\": \"Baby\", \"title\": \"Trẻ nhỏ\", \"linkUrl\": \"/categories?gender=kids&age=baby\", \"imageUrl\": \"https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/5996f829-5621-43ea-a4d0-a335d7704a09/Y+NK+BOXY+BKPK.png\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"kids\", \"subtitle\": null, \"badgeText\": \"30+\", \"sectionType\": \"category_card\", \"displayOrder\": 4, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:17:59'),(188,1,'UPDATE_PAGE_SECTION','page_sections',39,NULL,'{\"icon\": \"School\", \"title\": \"Đi học\", \"linkUrl\": \"/categories?gender=kids&category=lifestyle\", \"imageUrl\": \"https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/b621b2a0-de12-455e-abf3-b1d92f99af05/Y+NK+ELMNTL+BKPK+SHOEBOX.png\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"kids\", \"subtitle\": null, \"badgeText\": \"50+\", \"sectionType\": \"category_card\", \"displayOrder\": 5, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:18:18'),(189,1,'UPDATE_PAGE_SECTION','page_sections',40,NULL,'{\"icon\": \"Trophy\", \"title\": \"Thể thao\", \"linkUrl\": \"/categories?gender=kids&sport=running\", \"imageUrl\": \"https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/ca90e5f5-1499-4bb6-bf7a-0cc0d04f3945/ENT+LK+NK+DF+KIT+STAD+HM.png\", \"isActive\": 1, \"linkText\": null, \"pageSlug\": \"kids\", \"subtitle\": null, \"badgeText\": \"40+\", \"sectionType\": \"category_card\", \"displayOrder\": 6, \"mobileImageUrl\": null}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 10:19:02'),(190,1,'CREATE_COUPON','coupons',1,NULL,'{\"code\": \"BCBC\", \"discount_type\": \"percent\", \"discount_value\": 10}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 12:20:30'),(191,1,'DELETE_GIFT_CARD','gift_cards',1,'{\"id\": 1, \"status\": \"active\", \"currentBalance\": \"1000000.00\", \"cardNumberLast4\": \"5363\"}',NULL,'172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 12:40:53'),(192,1,'DELETE_GIFT_CARD','gift_cards',2,'{\"id\": 2, \"status\": \"active\", \"currentBalance\": \"100000.00\", \"cardNumberLast4\": \"1234\"}','{\"deletedAt\": \"2026-06-21T13:29:20.055Z\"}','172.18.0.1',NULL,'2026-06-21 13:29:20'),(193,1,'UPDATE_FAQ_CATEGORY','faq_categories',1,'{\"id\": 1, \"icon\": \"shopping-cart\", \"name\": \"Đặt hàng\", \"slug\": \"order\", \"isActive\": 1, \"position\": 1, \"createdAt\": \"2025-12-06T14:11:35.000Z\", \"description\": \"Câu hỏi về quy trình đặt hàng\", \"sectionLinks\": null}','{\"isActive\": 0}','172.18.0.1',NULL,'2026-06-21 13:29:32'),(194,1,'UPDATE_FAQ_CATEGORY','faq_categories',1,'{\"id\": 1, \"icon\": \"shopping-cart\", \"name\": \"Đặt hàng\", \"slug\": \"order\", \"isActive\": 0, \"position\": 1, \"createdAt\": \"2025-12-06T14:11:35.000Z\", \"description\": \"Câu hỏi về quy trình đặt hàng\", \"sectionLinks\": null}','{\"isActive\": 1}','172.18.0.1',NULL,'2026-06-21 13:29:32'),(195,1,'UPDATE_ORDER_STATUS','orders',2,'{\"oldStatus\": \"processing\"}','{\"status\": \"shipped\", \"orderNumber\": \"NK1781591888561_E1B80B\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 15:42:34'),(196,1,'UPDATE_ORDER_STATUS','orders',2,'{\"oldStatus\": \"shipped\"}','{\"status\": \"delivered\", \"orderNumber\": \"NK1781591888561_E1B80B\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-21 15:44:06'),(197,1,'UPDATE_ORDER_STATUS','orders',1,'{\"oldStatus\": \"confirmed\"}','{\"status\": \"processing\", \"orderNumber\": \"NK1781574192081_BE714C\"}','172.18.0.1',NULL,'2026-06-21 22:28:57'),(198,1,'UPDATE_ORDER_STATUS','orders',1,'{\"oldStatus\": \"processing\"}','{\"status\": \"shipped\", \"orderNumber\": \"NK1781574192081_BE714C\"}','172.18.0.1',NULL,'2026-06-21 22:28:57'),(199,1,'UPDATE_ORDER_STATUS','orders',1,'{\"oldStatus\": \"shipped\"}','{\"status\": \"delivered\", \"orderNumber\": \"NK1781574192081_BE714C\"}','172.18.0.1',NULL,'2026-06-21 22:28:58'),(200,1,'UPDATE_ORDER_STATUS','orders',1,'{\"oldStatus\": \"confirmed\"}','{\"status\": \"processing\", \"orderNumber\": \"NK1781574192081_BE714C\"}','172.18.0.1',NULL,'2026-06-21 22:36:07'),(201,1,'UPDATE_ORDER_STATUS','orders',1,'{\"oldStatus\": \"processing\"}','{\"status\": \"shipped\", \"orderNumber\": \"NK1781574192081_BE714C\"}','172.18.0.1',NULL,'2026-06-21 22:36:07'),(202,1,'UPDATE_ORDER_STATUS','orders',1,'{\"oldStatus\": \"shipped\"}','{\"status\": \"delivered\", \"orderNumber\": \"NK1781574192081_BE714C\"}','172.18.0.1',NULL,'2026-06-21 22:36:07'),(203,1,'CREATE_STORE','stores',4,NULL,'{\"city\": \"Hồ Chí Minh\", \"name\": \"TOAN Store Landmark 81 Test\", \"address\": \"Tầng trệt, Landmark 81, Quận Bình Thạnh\"}','172.18.0.1','node','2026-06-21 23:15:45'),(204,1,'UPDATE_STORE','stores',4,NULL,'{\"name\": \"TOAN Store Landmark 81 Test Updated\", \"slug\": \"toan-store-landmark-81-test-updated\", \"address\": \"Tầng trệt, Landmark 81, Quận Bình Thạnh (Updated)\", \"isActive\": 0, \"hasHoursUpdate\": false}','172.18.0.1','node','2026-06-21 23:15:45'),(205,1,'DELETE_STORE','stores',4,NULL,'{\"deleted\": true}','172.18.0.1','node','2026-06-21 23:15:45'),(206,1,'TOGGLE_PRODUCT_STATUS','products',22,'{\"isActive\": true}','{\"isActive\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-22 01:26:48'),(207,1,'CREATE_GIFT_CARD','gift_cards',NULL,NULL,'{\"card_last4\": \"5364\", \"initial_balance\": 100000}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-22 01:45:42'),(208,1,'UPDATE_ORDER_STATUS','orders',3,'{\"oldStatus\": \"pending\"}','{\"status\": \"pending_payment_confirmation\", \"orderNumber\": \"NK1782557317864_B0A493\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-27 10:49:45'),(209,1,'UPDATE_ORDER_STATUS','orders',3,'{\"oldStatus\": \"pending_payment_confirmation\"}','{\"status\": \"payment_received\", \"orderNumber\": \"NK1782557317864_B0A493\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-27 10:49:48'),(210,1,'UPDATE_ORDER_STATUS','orders',3,'{\"oldStatus\": \"payment_received\"}','{\"status\": \"processing\", \"orderNumber\": \"NK1782557317864_B0A493\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-27 10:50:07'),(211,1,'UPDATE_ORDER_STATUS','orders',3,'{\"oldStatus\": \"processing\"}','{\"status\": \"shipped\", \"orderNumber\": \"NK1782557317864_B0A493\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-27 10:50:13'),(212,1,'UPDATE_ORDER_STATUS','orders',3,'{\"oldStatus\": \"shipped\"}','{\"status\": \"delivered\", \"orderNumber\": \"NK1782557317864_B0A493\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-27 10:50:21'),(213,1,'PATCH_USER','users',1,NULL,'{\"is_banned\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-27 15:37:40'),(214,1,'PATCH_USER','users',1,NULL,'{\"is_banned\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-27 15:38:31'),(215,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 1, \"twoFactorEnabled\": 0}','{\"two_factor_enabled\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-27 15:48:17'),(216,1,'UPDATE_STAFF','admin_users',2,'{\"roleId\": 5, \"isActive\": 1, \"twoFactorEnabled\": 1}','{\"two_factor_enabled\": false}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-27 15:48:18'),(217,1,'DELETE_JOB_POSITION','job_positions',1,NULL,'{\"deletedId\": \"1\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 07:28:38'),(218,1,'UPDATE_ORDER_STATUS','orders',6,'{\"oldStatus\": \"pending\"}','{\"status\": \"pending_payment_confirmation\", \"orderNumber\": \"NK1782609449472_804E72\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 07:35:26'),(219,1,'UPDATE_ORDER_STATUS','orders',6,'{\"oldStatus\": \"pending_payment_confirmation\"}','{\"status\": \"cancelled\", \"orderNumber\": \"NK1782609449472_804E72\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 08:25:56'),(220,1,'PATCH_USER','users',1,NULL,'{\"is_banned\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 11:27:53'),(221,1,'PATCH_USER','users',1,NULL,'{\"is_banned\": 0}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 11:28:12'),(222,1,'VIEW_CUSTOMER_NOTES','users',1,NULL,NULL,'172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 15:34:17'),(223,1,'SUPPORT_ASSIGN_CHAT','support_chats',4,'{}','{\"assignedAdminId\": 1}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 15:34:19'),(224,1,'SUPPORT_RESOLVE_CHAT','support_chats',4,'{\"previousStatus\": \"active\"}','{\"status\": \"resolved\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 15:34:21'),(225,1,'CREATE_JOB_POSITION','job_positions',2,NULL,'{\"type\": \"Full-time\", \"title\": \"Backend Developer \", \"location\": \"TP. Hồ Chí Minh\", \"department\": \"Công Nghệ\"}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 15:42:36'),(226,1,'DELETE_CONTACT_REQUEST','contact_messages',2,'{\"id\": 2, \"name\": \"Test Tester\", \"email\": \"test@example.com\", \"status\": \"new\", \"userId\": null, \"message\": \"This is a valid long message of more than 10 characters\", \"subject\": \"order\", \"createdAt\": \"2026-06-21T13:48:39.000Z\", \"updatedAt\": \"2026-06-21T13:48:39.000Z\", \"adminNotes\": null}','{\"deleted\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 16:14:11'),(227,1,'CREATE_GIFT_CARD','gift_cards',NULL,NULL,'{\"card_last4\": \"1213\", \"initial_balance\": 1000000}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-28 16:16:39'),(228,1,'UPDATE_NEWS','news',4,NULL,'{\"slug\": \"test\", \"title\": \"test\", \"category\": \"Sản Phẩm\", \"is_published\": true}','172.18.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36','2026-06-29 22:25:57');
/*!40000 ALTER TABLE `admin_activity_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin_users`
--

DROP TABLE IF EXISTS `admin_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `username` varchar(100) NOT NULL,
  `email` varchar(255) NOT NULL,
  `email_hash` varchar(64) DEFAULT NULL,
  `email_encrypted` text,
  `is_encrypted` tinyint(1) DEFAULT '0',
  `password` varchar(255) DEFAULT NULL,
  `full_name` varchar(255) DEFAULT NULL,
  `bio` text,
  `avatar_url` varchar(1000) DEFAULT NULL,
  `social_links` json DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `last_login` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL COMMENT 'Soft delete timestamp — NULL = active, NOT NULL = deleted',
  `role_id` bigint unsigned DEFAULT NULL,
  `failed_login_attempts` int DEFAULT '0',
  `lockout_until` timestamp NULL DEFAULT NULL,
  `two_factor_secret` text,
  `two_factor_enabled` tinyint(1) DEFAULT '0',
  `two_factor_type` varchar(20) DEFAULT 'email',
  `two_factor_backup_codes` json DEFAULT NULL,
  `token_version` int DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `idx_admin_email_hash` (`email_hash`),
  KEY `idx_admin_deleted_at` (`deleted_at`),
  KEY `fk_admin_users_role` (`role_id`),
  CONSTRAINT `fk_admin_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_users`
--

LOCK TABLES `admin_users` WRITE;
/*!40000 ALTER TABLE `admin_users` DISABLE KEYS */;
INSERT INTO `admin_users` VALUES (1,'admin','admin@toanstore.com','79361cc16f1fd3d162b4e82985e49f42b3b26404b6a6305a8af6d1e683757229',NULL,0,'$2b$12$lp9Wn/vi07F3epq9TfDRgeQTo1I.OoMUTHO3DJy/Cs5cKNzGH55Yy','System Administrator',NULL,NULL,NULL,1,NULL,'2025-12-06 14:11:35','2026-06-22 07:34:04',NULL,4,0,NULL,'FG6S2VGXHFMPUXPCIOTMJ2EFZHXDRWBK',0,'totp',NULL,2),(2,'manager','***','a5439cc3f1e33de363a076783955e06411c87e9a3ca8fe910f50e448ce594699','118a798e8182d1349fb088c3ffb58891:92652e8de1ac8e770a28d89c375c7404:affef143de01324654257f2ec03133475a645f3b5d',1,NULL,'Store Manager',NULL,NULL,NULL,1,NULL,'2025-12-06 14:11:35','2026-06-27 15:48:18',NULL,5,0,NULL,NULL,0,'email',NULL,19);
/*!40000 ALTER TABLE `admin_users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `archive_admin_activity_logs`
--

DROP TABLE IF EXISTS `archive_admin_activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `archive_admin_activity_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `admin_user_id` bigint unsigned NOT NULL,
  `action` varchar(255) NOT NULL,
  `entity_type` varchar(100) DEFAULT NULL,
  `entity_id` bigint unsigned DEFAULT NULL,
  `old_values` json DEFAULT NULL,
  `new_values` json DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_admin_user` (`admin_user_id`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_entity_created` (`entity_type`,`entity_id`,`created_at` DESC),
  KEY `idx_action_created` (`action`,`created_at` DESC),
  KEY `fk_archive_admin_user` (`admin_user_id`),
  CONSTRAINT `fk_archive_admin_user_id` FOREIGN KEY (`admin_user_id`) REFERENCES `admin_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `archive_admin_activity_logs`
--

LOCK TABLES `archive_admin_activity_logs` WRITE;
/*!40000 ALTER TABLE `archive_admin_activity_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `archive_admin_activity_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `archive_search_analytics`
--

DROP TABLE IF EXISTS `archive_search_analytics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `archive_search_analytics` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `query` varchar(255) NOT NULL,
  `category_filter` varchar(100) DEFAULT NULL,
  `results_count` int DEFAULT '0',
  `processing_time_ms` int DEFAULT '0',
  `user_id` bigint unsigned DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_query` (`query`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_query_created` (`query`,`created_at` DESC),
  KEY `idx_category_created` (`category_filter`,`created_at` DESC),
  KEY `idx_user_created` (`user_id`,`created_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `archive_search_analytics`
--

LOCK TABLES `archive_search_analytics` WRITE;
/*!40000 ALTER TABLE `archive_search_analytics` DISABLE KEYS */;
/*!40000 ALTER TABLE `archive_search_analytics` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `archive_security_logs`
--

DROP TABLE IF EXISTS `archive_security_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `archive_security_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL,
  `admin_id` bigint unsigned DEFAULT NULL,
  `event_type` varchar(100) NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `details` json DEFAULT NULL,
  `status` varchar(50) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_event` (`event_type`),
  KEY `idx_ip` (`ip_address`),
  KEY `idx_user` (`user_id`),
  KEY `idx_created` (`created_at`),
  KEY `idx_security_event_time` (`event_type`,`created_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `archive_security_logs`
--

LOCK TABLES `archive_security_logs` WRITE;
/*!40000 ALTER TABLE `archive_security_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `archive_security_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `attribute_values`
--

DROP TABLE IF EXISTS `attribute_values`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attribute_values` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `attribute_id` bigint unsigned NOT NULL,
  `value` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `label` varchar(255) DEFAULT NULL,
  `position` int DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `attribute_id` (`attribute_id`),
  CONSTRAINT `attribute_values_ibfk_1` FOREIGN KEY (`attribute_id`) REFERENCES `attributes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attribute_values`
--

LOCK TABLES `attribute_values` WRITE;
/*!40000 ALTER TABLE `attribute_values` DISABLE KEYS */;
/*!40000 ALTER TABLE `attribute_values` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `attributes`
--

DROP TABLE IF EXISTS `attributes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attributes` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `slug` varchar(100) NOT NULL,
  `type` enum('text','number','select','color','boolean') DEFAULT 'text',
  `is_filterable` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attributes`
--

LOCK TABLES `attributes` WRITE;
/*!40000 ALTER TABLE `attributes` DISABLE KEYS */;
/*!40000 ALTER TABLE `attributes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `banners`
--

DROP TABLE IF EXISTS `banners`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `banners` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `description` text,
  `image_url` varchar(1000) NOT NULL,
  `mobile_image_url` varchar(1000) DEFAULT NULL,
  `link_url` varchar(1000) DEFAULT NULL,
  `link_text` varchar(100) DEFAULT NULL,
  `position` varchar(50) DEFAULT 'homepage',
  `display_order` int DEFAULT '0',
  `start_date` timestamp NULL DEFAULT NULL,
  `end_date` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `click_count` int DEFAULT '0',
  `impression_count` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_position` (`position`),
  KEY `idx_active_dates` (`is_active`,`start_date`,`end_date`),
  KEY `idx_display_order` (`display_order`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `banners`
--

LOCK TABLES `banners` WRITE;
/*!40000 ALTER TABLE `banners` DISABLE KEYS */;
INSERT INTO `banners` VALUES (2,'Giảm giá đến 50%','Flash Sale cuối năm - Ưu đãi cực lớn cho các sản phẩm chọn lọc','https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1600&q=80','','http://localhost:3000/categories','Xem Ngay','homepage',2,'2025-12-09 06:03:21','2027-03-13 01:56:01',1,0,200,'2025-12-09 06:03:21','2026-06-21 11:57:26'),(3,'TOAN Pro Training','Trang bị cho tập luyện với dòng sản phẩm TOAN Store Pro','https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=1600&q=80','','http://localhost:3000/clothing','Khám Phá','homepage',3,'2025-12-09 06:03:21','2027-03-13 01:56:01',1,9,884,'2025-12-09 06:03:21','2026-06-21 11:57:26');
/*!40000 ALTER TABLE `banners` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `brands`
--

DROP TABLE IF EXISTS `brands`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `brands` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(200) NOT NULL,
  `slug` varchar(255) DEFAULT NULL,
  `description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `brands`
--

LOCK TABLES `brands` WRITE;
/*!40000 ALTER TABLE `brands` DISABLE KEYS */;
INSERT INTO `brands` VALUES (1,'Nike','nike','Just Do It','2025-12-06 14:11:35'),(2,'Jordan','jordan','Air Jordan Brand','2025-12-06 14:11:35'),(3,'Nike SB','nike-sb','Nike Skateboarding','2025-12-06 14:11:35');
/*!40000 ALTER TABLE `brands` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bulk_discounts`
--

DROP TABLE IF EXISTS `bulk_discounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bulk_discounts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `discount_percentage` int NOT NULL,
  `category_id` bigint unsigned DEFAULT NULL,
  `start_time` timestamp NOT NULL,
  `end_time` timestamp NOT NULL,
  `is_active` tinyint DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_bulk_active` (`is_active`),
  KEY `idx_bulk_time` (`start_time`,`end_time`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bulk_discounts`
--

LOCK TABLES `bulk_discounts` WRITE;
/*!40000 ALTER TABLE `bulk_discounts` DISABLE KEYS */;
INSERT INTO `bulk_discounts` VALUES (1,'test',10,NULL,'2026-06-20 20:30:00','2026-06-27 20:30:00',1,'2026-06-20 13:20:35','2026-06-20 13:20:35'),(2,'test',80,NULL,'2026-06-20 14:08:00','2026-06-27 20:30:00',1,'2026-06-20 13:44:39','2026-06-21 09:34:54');
/*!40000 ALTER TABLE `bulk_discounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cart_items`
--

DROP TABLE IF EXISTS `cart_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cart_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `cart_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `product_variant_id` bigint unsigned DEFAULT NULL,
  `size` varchar(10) NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `price` decimal(12,2) NOT NULL,
  `added_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `cart_id` (`cart_id`),
  KEY `product_id` (`product_id`),
  KEY `product_variant_id` (`product_variant_id`),
  CONSTRAINT `cart_items_ibfk_1` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `cart_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `cart_items_ibfk_3` FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cart_items`
--

LOCK TABLES `cart_items` WRITE;
/*!40000 ALTER TABLE `cart_items` DISABLE KEYS */;
INSERT INTO `cart_items` VALUES (12,4,5,35,'40',1,5589000.00,'2026-06-27 23:35:51','2026-06-27 23:35:51');
/*!40000 ALTER TABLE `cart_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `carts`
--

DROP TABLE IF EXISTS `carts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `carts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL,
  `session_id` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `expires_at` timestamp NULL DEFAULT NULL,
  `abandoned_email_sent` tinyint DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `carts_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `carts`
--

LOCK TABLES `carts` WRITE;
/*!40000 ALTER TABLE `carts` DISABLE KEYS */;
INSERT INTO `carts` VALUES (4,1,NULL,'2026-06-16 01:32:00','2026-06-16 01:32:00',NULL,0);
/*!40000 ALTER TABLE `carts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `parent_id` bigint unsigned DEFAULT NULL,
  `name` varchar(200) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `description` text,
  `image_url` varchar(1000) DEFAULT NULL,
  `position` int DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `meta_title` varchar(255) DEFAULT NULL,
  `meta_description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  KEY `parent_id` (`parent_id`),
  KEY `idx_deleted_at` (`deleted_at`),
  CONSTRAINT `categories_ibfk_1` FOREIGN KEY (`parent_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES (1,NULL,'Running','running','Running shoes and apparel',NULL,1,1,NULL,NULL,'2025-12-06 14:11:35','2026-06-20 14:11:35',NULL),(2,NULL,'Basketball','basketball','Basketball shoes and gear',NULL,2,1,NULL,NULL,'2025-12-06 14:11:35','2026-03-18 02:19:03',NULL),(3,NULL,'Training','training','Training and gym equipment',NULL,3,1,NULL,NULL,'2025-12-06 14:11:35','2026-03-18 02:19:03',NULL),(4,NULL,'Lifestyle','lifestyle','Casual and lifestyle products',NULL,4,1,NULL,NULL,'2025-12-06 14:11:35','2026-06-19 12:05:24',NULL),(5,NULL,'Jordan','jordan','Air Jordan collection',NULL,5,1,NULL,NULL,'2025-12-06 14:11:35','2026-03-18 02:19:03',NULL),(6,NULL,'Football','football','Football boots and equipment',NULL,6,1,NULL,NULL,'2025-12-06 14:11:35','2026-06-19 12:05:54',NULL);
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `category_attributes`
--

DROP TABLE IF EXISTS `category_attributes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `category_attributes` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `category_id` bigint unsigned NOT NULL,
  `name` varchar(200) NOT NULL,
  `type` enum('text','number','select','boolean') DEFAULT 'text',
  `input_type` varchar(50) DEFAULT 'text',
  `is_filterable` tinyint(1) DEFAULT '0',
  `is_required` tinyint DEFAULT '0',
  `options` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `category_id` (`category_id`),
  CONSTRAINT `category_attributes_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `category_attributes`
--

LOCK TABLES `category_attributes` WRITE;
/*!40000 ALTER TABLE `category_attributes` DISABLE KEYS */;
/*!40000 ALTER TABLE `category_attributes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `collections`
--

DROP TABLE IF EXISTS `collections`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `collections` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(200) NOT NULL,
  `slug` varchar(255) DEFAULT NULL,
  `description` text,
  `image_url` varchar(1000) DEFAULT NULL,
  `is_active` tinyint DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `collections`
--

LOCK TABLES `collections` WRITE;
/*!40000 ALTER TABLE `collections` DISABLE KEYS */;
INSERT INTO `collections` VALUES (1,'Air Max','air-max','Air Max collection',NULL,1,'2025-12-06 14:11:35','2026-06-15 13:28:18',NULL),(2,'Air Force','air-force','Air Force collection',NULL,1,'2025-12-06 14:11:35','2026-06-15 13:28:18',NULL),(3,'Dunk','dunk','Nike Dunk collection',NULL,1,'2025-12-06 14:11:35','2026-06-15 13:28:18',NULL),(4,'Pegasus','pegasus','Pegasus running collection',NULL,1,'2025-12-06 14:11:35','2026-06-15 13:28:18',NULL);
/*!40000 ALTER TABLE `collections` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contact_messages`
--

DROP TABLE IF EXISTS `contact_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `contact_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `subject` varchar(500) NOT NULL,
  `message` text NOT NULL,
  `status` enum('new','read','replied','in_progress','resolved','closed') DEFAULT 'new',
  `user_id` bigint unsigned DEFAULT NULL,
  `admin_notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `contact_messages_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contact_messages`
--

LOCK TABLES `contact_messages` WRITE;
/*!40000 ALTER TABLE `contact_messages` DISABLE KEYS */;
INSERT INTO `contact_messages` VALUES (1,'hi','thanhtoan06092004@gmail.com','order','hifrendddd','new',NULL,NULL,'2026-06-21 13:32:03','2026-06-21 13:32:03');
/*!40000 ALTER TABLE `contact_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cookie_consents`
--

DROP TABLE IF EXISTS `cookie_consents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cookie_consents` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `session_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `consents` json DEFAULT NULL,
  `preferences` json NOT NULL,
  `ip_address` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `session_id` (`session_id`),
  KEY `idx_session` (`session_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cookie_consents`
--

LOCK TABLES `cookie_consents` WRITE;
/*!40000 ALTER TABLE `cookie_consents` DISABLE KEYS */;
/*!40000 ALTER TABLE `cookie_consents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `coupon_usage`
--

DROP TABLE IF EXISTS `coupon_usage`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `coupon_usage` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `coupon_id` bigint unsigned DEFAULT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `order_id` bigint unsigned DEFAULT NULL,
  `used_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_coupon` (`user_id`,`coupon_id`),
  KEY `user_id` (`user_id`),
  KEY `order_id` (`order_id`),
  KEY `coupon_usage_ibfk_1` (`coupon_id`),
  CONSTRAINT `coupon_usage_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `coupon_usage_ibfk_3` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_coupon_usage_coupon` FOREIGN KEY (`coupon_id`) REFERENCES `coupons` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `coupon_usage`
--

LOCK TABLES `coupon_usage` WRITE;
/*!40000 ALTER TABLE `coupon_usage` DISABLE KEYS */;
INSERT INTO `coupon_usage` VALUES (1,1,1,3,'2026-06-27 10:48:37');
/*!40000 ALTER TABLE `coupon_usage` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `coupons`
--

DROP TABLE IF EXISTS `coupons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `coupons` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(100) NOT NULL COMMENT 'Publicly shareable discount code. Applied at checkout for all eligible users.',
  `description` varchar(255) DEFAULT NULL,
  `discount_type` enum('fixed','percent') DEFAULT 'fixed',
  `discount_value` decimal(12,2) NOT NULL,
  `applicable_tier` enum('bronze','silver','gold','platinum') DEFAULT 'bronze',
  `min_order_amount` decimal(12,2) DEFAULT NULL,
  `applicable_categories` json DEFAULT NULL,
  `max_discount_amount` decimal(12,2) DEFAULT NULL,
  `starts_at` timestamp NULL DEFAULT NULL,
  `ends_at` timestamp NULL DEFAULT NULL,
  `usage_limit` int DEFAULT NULL,
  `usage_limit_per_user` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  KEY `idx_deleted_at` (`deleted_at`),
  KEY `idx_code_dates` (`code`,`starts_at`,`ends_at`),
  KEY `idx_coupons_active` (`deleted_at`,`ends_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `coupons`
--

LOCK TABLES `coupons` WRITE;
/*!40000 ALTER TABLE `coupons` DISABLE KEYS */;
INSERT INTO `coupons` VALUES (1,'BCBC','Giảm 50k','percent',10.00,'bronze',1000000.00,NULL,50000.00,'2026-06-19 17:00:00','2026-10-19 17:00:00',NULL,NULL,'2026-06-21 12:20:30',NULL,'2026-06-21 12:20:30');
/*!40000 ALTER TABLE `coupons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customer_notes`
--

DROP TABLE IF EXISTS `customer_notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customer_notes` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `admin_id` bigint unsigned NOT NULL,
  `note` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_note_user` (`user_id`),
  KEY `idx_note_admin` (`admin_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customer_notes`
--

LOCK TABLES `customer_notes` WRITE;
/*!40000 ALTER TABLE `customer_notes` DISABLE KEYS */;
/*!40000 ALTER TABLE `customer_notes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `daily_metrics`
--

DROP TABLE IF EXISTS `daily_metrics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `daily_metrics` (
  `date` date NOT NULL,
  `revenue` decimal(15,2) DEFAULT '0.00',
  `orders_count` int DEFAULT '0',
  `customers_count` int DEFAULT '0',
  `cancelled_count` int DEFAULT '0',
  `total_cost` decimal(15,2) DEFAULT '0.00',
  `net_profit` decimal(15,2) DEFAULT '0.00',
  `updated_at` timestamp NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  `pageviews_count` int DEFAULT '0',
  `visitors_count` int DEFAULT '0',
  PRIMARY KEY (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `daily_metrics`
--

LOCK TABLES `daily_metrics` WRITE;
/*!40000 ALTER TABLE `daily_metrics` DISABLE KEYS */;
INSERT INTO `daily_metrics` VALUES ('2026-05-22',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',723,347),('2026-05-23',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1129,280),('2026-05-24',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1038,320),('2026-05-25',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1909,472),('2026-05-26',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',576,135),('2026-05-27',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1005,232),('2026-05-28',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',283,139),('2026-05-29',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1000,326),('2026-05-30',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',348,144),('2026-05-31',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',742,230),('2026-06-01',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',605,189),('2026-06-02',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',464,192),('2026-06-03',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1561,372),('2026-06-04',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',952,435),('2026-06-05',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',426,178),('2026-06-06',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',370,160),('2026-06-07',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1281,401),('2026-06-08',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1546,377),('2026-06-09',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1909,457),('2026-06-10',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',667,192),('2026-06-11',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1398,461),('2026-06-12',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',349,109),('2026-06-13',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1709,404),('2026-06-14',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',969,220),('2026-06-15',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',795,195),('2026-06-16',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1552,487),('2026-06-17',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',714,217),('2026-06-18',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',474,221),('2026-06-19',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',628,155),('2026-06-20',0.00,0,0,0,0.00,0.00,'2026-06-20 02:55:21',1081,358);
/*!40000 ALTER TABLE `daily_metrics` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `data_requests`
--

DROP TABLE IF EXISTS `data_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `data_requests` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `request_type` enum('export','delete','modify') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('pending','processing','completed','rejected') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `reason` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT 'User reason for the request',
  `admin_notes` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `completed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_status` (`status`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `data_requests_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `data_requests`
--

LOCK TABLES `data_requests` WRITE;
/*!40000 ALTER TABLE `data_requests` DISABLE KEYS */;
INSERT INTO `data_requests` VALUES (1,1,'export','pending',NULL,NULL,NULL,'2026-06-16 04:31:13','2026-06-16 04:31:13');
/*!40000 ALTER TABLE `data_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `email_templates`
--

DROP TABLE IF EXISTS `email_templates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `email_templates` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `html_body` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `variables` text COLLATE utf8mb4_unicode_ci,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email_templates_slug_unique` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `email_templates`
--

LOCK TABLES `email_templates` WRITE;
/*!40000 ALTER TABLE `email_templates` DISABLE KEYS */;
INSERT INTO `email_templates` VALUES (1,'Xác nhận đơn hàng','order_confirmation','Cám ơn bạn đã đặt hàng tại TOAN Store - Mã đơn: {{order_number}}','<h1>Chào {{customer_name}},</h1><p>Đơn hàng của bạn đã được tiếp nhận và đang được xử lý.</p><p>Tổng tiền: {{order_total}}</p>','customer_name, order_number, order_total','Gửi ngay khi khách hàng đặt hàng thành công.','2026-06-19 08:38:33'),(2,'Khôi phục mật khẩu','password_reset','Yêu cầu thay đổi mật khẩu tại TOAN Store','<p>Bạn nhận được email này vì có yêu cầu đổi mật khẩu. Vui lòng click vào link: <a href=\"{{reset_link}}\">Đổi mật khẩu</a></p>','reset_link','Gửi khi khách hàng sử dụng tính năng \"Quên mật khẩu\".','2026-06-19 08:38:33'),(3,'Chào mừng thành viên mới','welcome_email','Chào mừng bạn đến với đại gia đình TOAN Store!','<h1>Chào mừng {{customer_name}}!</h1><p>Cám ơn bạn đã đăng ký tài khoản. Hãy bắt đầu mua sắm ngay!</p>','customer_name','Gửi ngay khi khách hàng đăng ký tài khoản thành công.','2026-06-19 08:38:33'),(10,'Chúc mừng sinh nhật','birthday_email','Chúc mừng sinh nhật {{customer_name}}! Nhận quà từ TOAN Store','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>TOAN Store chúc bạn một ngày sinh nhật thật ý nghĩa và rạng rỡ.</p><p style=\"margin-top: 20px;\">Để ngày vui thêm trọn vẹn, chúng tôi dành tặng bạn món quà nhỏ:</p><div style=\"border: 2px solid #000; background-color: #fff; margin: 30px 0; text-align: center; padding: 20px;\"><p style=\"margin: 0; color: #666; font-size: 12px; letter-spacing: 2px;\">VOUCHER QUÀ TẶNG</p><h2 style=\"font-size: 40px; margin: 10px 0;\">{{discount_value}}</h2><div style=\"background: #000; color: #fff; padding: 10px; display: inline-block; letter-spacing: 3px; font-weight: bold; font-size: 20px;\">{{voucher_code}}</div></div><p style=\"font-size: 14px; color: #555;\">Mã giảm giá có hiệu lực trong vòng 30 ngày kể từ hôm nay.</p>','customer_name, voucher_code, discount_value','Gửi chúc mừng sinh nhật khách hàng kèm mã giảm giá.','2026-06-21 00:06:51'),(11,'Gửi mã giảm giá','voucher_email','Quà tặng đặc biệt: Nhận ngay mã giảm giá {{discount_value}} từ TOAN Store','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Chúng tôi xin gửi tặng bạn một mã giảm giá đặc biệt để mua sắm các sản phẩm mới nhất tại TOAN Store:</p><div style=\"border: 2px dashed #f04e40; background-color: #fcfcfc; margin: 30px 0; text-align: center; padding: 20px;\"><p style=\"margin: 0; color: #666; font-size: 12px; letter-spacing: 2px;\">MÃ GIẢM GIÁ</p><h2 style=\"font-size: 40px; margin: 10px 0; color: #f04e40;\">{{discount_value}}</h2><div style=\"background: #f04e40; color: #fff; padding: 10px; display: inline-block; letter-spacing: 3px; font-weight: bold; font-size: 20px;\">{{voucher_code}}</div></div><p style=\"font-size: 14px; color: #555;\">Mã giảm giá có hiệu lực đến ngày {{expiry_date}}.</p>','customer_name, voucher_code, discount_value, expiry_date','Gửi mã giảm giá khuyến mãi/tri ân cho khách hàng.','2026-06-21 00:06:51'),(12,'Đơn hàng đang giao','shipping_notification','Đơn hàng #{{order_number}} đang được giao - TOAN Store','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Đơn hàng <strong style=\"color: #111;\">#{{order_number}}</strong> của bạn đã được giao cho đơn vị vận chuyển.</p><div style=\"text-align: left; padding: 15px; background: #f9f9f9; border-radius: 8px; margin: 20px 0;\"><p style=\"margin: 5px 0;\"><strong>Đơn vị vận chuyển:</strong> {{carrier}}</p><p style=\"margin: 5px 0;\"><strong>Mã vận đơn:</strong> {{tracking_number}}</p></div><p>Hãy sẵn sàng nhận hàng nhé!</p>','customer_name, order_number, carrier, tracking_number','Gửi khi đơn hàng chuyển sang trạng thái đang giao.','2026-06-21 00:06:51'),(13,'Giao hàng thành công','delivery_confirmation','Đơn hàng #{{order_number}} đã giao thành công - TOAN Store','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Đơn hàng <strong style=\"color: #111;\">#{{order_number}}</strong> đã được giao thành công!</p><p>Cảm ơn bạn đã mua sắm tại TOAN Store. Chúng tôi hy vọng bạn hài lòng với sản phẩm đã nhận.</p>','customer_name, order_number','Gửi khi đơn hàng giao thành công đến tay khách hàng.','2026-06-21 00:06:51'),(14,'Hủy đơn hàng','order_cancelled','Xác nhận hủy đơn hàng #{{order_number}} - TOAN Store','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Đơn hàng <strong style=\"color: #111;\">#{{order_number}}</strong> của bạn đã được hủy thành công theo yêu cầu.</p><p>Nếu bạn đã thanh toán online, số tiền sẽ được hoàn trả về phương thức thanh toán ban đầu trong vòng 3-5 ngày làm việc.</p>','customer_name, order_number','Gửi xác nhận khi đơn hàng bị hủy.','2026-06-21 00:06:51'),(15,'Cảnh báo đăng nhập mới','new_login_alert','Cảnh báo: Đăng nhập mới vào tài khoản TOAN Store','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Chúng tôi phát hiện một phiên đăng nhập mới vào tài khoản của bạn tại TOAN Store.</p><div style=\"border-left: 4px solid #18181b; padding: 15px; background: #f9f9f9; margin: 20px 0;\"><p style=\"margin: 5px 0;\"><strong>Thời gian:</strong> {{login_time}}</p><p style=\"margin: 5px 0;\"><strong>Địa chỉ IP:</strong> {{ip_address}}</p><p style=\"margin: 5px 0;\"><strong>Vị trí (Dự đoán):</strong> {{location}}</p><p style=\"margin: 5px 0;\"><strong>Thiết bị/Trình duyệt:</strong> {{device}}</p></div><p style=\"font-size: 14px;\">Nếu đây là bạn, bạn có thể bỏ qua email này.</p><p style=\"color: #d32f2f; font-size: 14px; font-weight: bold;\">Nếu không phải bạn, vui lòng đổi mật khẩu ngay lập tức!</p>','customer_name, login_time, ip_address, location, device','Gửi cảnh báo bảo mật khi phát hiện đăng nhập lạ.','2026-06-21 00:06:52'),(16,'Thay đổi mật khẩu','password_changed','Mật khẩu tài khoản của bạn đã được thay đổi','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Mật khẩu tài khoản TOAN Store của bạn vừa được thay đổi thành công.</p><div style=\"border-left: 4px solid #20bf6b; padding: 15px; background: #f9f9f9; margin: 20px 0;\"><p style=\"margin: 5px 0;\"><strong>Thời gian:</strong> {{change_time}}</p><p style=\"margin: 5px 0;\"><strong>Từ địa chỉ IP:</strong> {{ip_address}}</p></div><p style=\"font-size: 14px;\">Nếu bạn thực hiện thay đổi này, bạn có thể an tâm bỏ qua email này.</p><p style=\"color: #d32f2f; font-size: 14px; font-weight: bold;\">Nếu không phải bạn, hãy liên hệ ngay bộ phận hỗ trợ!</p>','customer_name, change_time, ip_address','Gửi thông báo xác nhận mật khẩu đã đổi thành công.','2026-06-21 00:06:52'),(17,'Nhắc nhở giỏ hàng bị bỏ quên','abandoned_cart','Bạn quên {{item_count}} sản phẩm trong giỏ hàng! - TOAN Store','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Bạn còn <strong>{{item_count}} sản phẩm</strong> trong giỏ hàng đang chờ bạn!</p><div style=\"text-align: left; padding: 15px; background: #f9f9f9; border-radius: 8px; margin: 20px 0;\"><p style=\"margin: 0 0 10px 0;\"><strong>Sản phẩm:</strong> {{product_names}}</p><p style=\"font-size: 20px; font-weight: bold; margin: 0;\">Tổng cộng: {{cart_total}}</p></div><p>Đừng để sản phẩm yêu thích hết hàng nhé! Hoàn tất đơn hàng ngay bây giờ.</p>','customer_name, item_count, product_names, cart_total','Gửi nhắc nhở khi khách hàng bỏ sản phẩm vào giỏ nhưng chưa thanh toán.','2026-06-21 00:06:52'),(18,'Giảm giá sản phẩm yêu thích','wishlist_sale','Giảm giá: {{product_name}} trong danh sách yêu thích đã giảm giá!','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Sản phẩm trong danh sách yêu thích của bạn đang giảm giá cực tốt!</p><div style=\"border: 1px dashed #f04e40; padding: 15px; border-radius: 8px; margin: 20px 0;\"><h2 style=\"font-size: 20px; margin: 0;\">{{product_name}}</h2><p style=\"font-size: 18px; margin-top: 10px;\"><span style=\"text-decoration: line-through; color: #999;\">{{old_price}}</span><strong style=\"color: #f04e40; margin-left: 10px;\">{{new_price}}</strong></p></div><p>Hãy ghé website của chúng tôi để sở hữu ngay nhé!</p>','customer_name, product_name, old_price, new_price, product_id','Gửi khi sản phẩm trong danh sách yêu thích của khách hàng được giảm giá.','2026-06-21 00:06:52'),(19,'Sản phẩm yêu thích có hàng lại','wishlist_restock','Hàng về: {{product_name}} đã có hàng trở lại!','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Tin vui! Sản phẩm bạn quan tâm đã có hàng trở lại tại kho.</p><div style=\"padding: 15px; background: #e6f4ea; border-radius: 8px; margin: 20px 0;\"><h2 style=\"font-size: 20px; margin: 0;\">{{product_name}}</h2><p style=\"color: #28a745; font-weight: 600; margin-top: 8px;\">Đã có hàng (Restocked)</p></div><p>Hãy nhanh tay đặt mua trước khi hết hàng lần nữa nhé!</p>','customer_name, product_name, product_id','Gửi khi sản phẩm trong danh sách yêu thích có hàng trở lại trong kho.','2026-06-21 00:06:52'),(20,'Khảo sát ý kiến khách hàng','customer_survey','Chia sẻ trải nghiệm của bạn về đơn hàng #{{order_number}}','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Gần đây bạn đã nhận được sản phẩm từ đơn hàng <strong style=\"color: #111;\">#{{order_number}}</strong>.</p><p>Sự hài lòng của bạn là ưu tiên hàng đầu của chúng tôi. Hãy chia sẻ trải nghiệm mua sắm vừa qua của bạn nhé.</p>','customer_name, order_number','Gửi sau khi giao hàng thành công để khảo sát mức độ hài lòng.','2026-06-21 00:06:52'),(21,'Bản tin thành viên VIP','monthly_digest','Tổng kết hoạt động thành viên tháng này - {{customer_name}}','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Cùng nhìn lại hành trình thành viên của bạn tại TOAN Store trong tháng qua:</p><div style=\"padding: 20px; background: #f8fafc; border-radius: 12px; margin: 20px 0;\"><p style=\"margin: 5px 0;\">Hạng thành viên: <strong>{{tier}}</strong></p><p style=\"margin: 5px 0;\">Điểm tích lũy hiện có: <strong>{{current_points}}</strong></p><p style=\"margin: 5px 0;\">Số tiền đã tiết kiệm: <strong>{{money_saved}}</strong></p><p style=\"margin: 5px 0; color: #d32f2f;\">Điểm sắp hết hạn: <strong>{{points_near_expiry}}</strong></p></div>','customer_name, tier, current_points, money_saved, points_near_expiry','Gửi tổng kết điểm tích lũy và quyền lợi VIP hàng tháng.','2026-06-21 00:06:52'),(22,'Thăng hạng thành viên','tier_upgrade','Chúc mừng bạn đã thăng hạng {{new_tier}} tại TOAN Store!','<p>Xin chào&nbsp;<strong style=\"color: #111;\">{{customer_name}},</strong></p><p>Chúc mừng bạn! Nhờ sự ủng hộ nhiệt tình của bạn, mức thẻ hội viên của bạn vừa được thăng hạng thành công.</p><div style=\"border: 1px solid #eab308; background-color: #fefce8; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px;\"><h2 style=\"color: #ca8a04; font-size: 24px; margin: 0 0 10px 0;\">HẠNG {{new_tier}}</h2><p style=\"margin: 0; color: #555;\">Tổng điểm tích luỹ: <strong>{{total_points}} điểm</strong></p></div><p>Với hạng thẻ mới, bạn sẽ nhận được nhiều đặc quyền, ưu đãi chiết khấu và quà tặng độc quyền từ TOAN Store.</p>','customer_name, old_tier, new_tier, total_points','Gửi chúc mừng khi khách hàng được thăng hạng hội viên.','2026-06-21 00:06:52');
/*!40000 ALTER TABLE `email_templates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `external_api_keys`
--

DROP TABLE IF EXISTS `external_api_keys`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `external_api_keys` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `prefix` varchar(16) NOT NULL,
  `hashed_key` varchar(64) NOT NULL,
  `scopes` json NOT NULL,
  `status` enum('active','revoked') NOT NULL DEFAULT 'active',
  `expires_at` timestamp NULL DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT (now()),
  `updated_at` timestamp NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `id` (`id`),
  UNIQUE KEY `idx_hashed_key` (`hashed_key`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `external_api_keys`
--

LOCK TABLES `external_api_keys` WRITE;
/*!40000 ALTER TABLE `external_api_keys` DISABLE KEYS */;
INSERT INTO `external_api_keys` VALUES (1,'1','ts_a39688...','617cece70f2b35b18e04c0e76be963fc1c3cfa81282014e1e2e2d705919bbef5','[\"read:products\", \"write:products\", \"read:orders\", \"write:orders\", \"read:inventory\"]','revoked',NULL,NULL,'2026-06-19 12:00:06','2026-06-19 12:00:47');
/*!40000 ALTER TABLE `external_api_keys` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `faq_categories`
--

DROP TABLE IF EXISTS `faq_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `faq_categories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(200) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `description` text,
  `icon` varchar(100) DEFAULT NULL,
  `position` int DEFAULT '0',
  `section_links` json DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `faq_categories`
--

LOCK TABLES `faq_categories` WRITE;
/*!40000 ALTER TABLE `faq_categories` DISABLE KEYS */;
INSERT INTO `faq_categories` VALUES (1,'Đặt hàng','order','Câu hỏi về quy trình đặt hàng','shopping-cart',1,NULL,1,'2025-12-06 14:11:35'),(2,'Vận chuyển','shipping','Thông tin về vận chuyển và giao hàng','truck',2,NULL,1,'2025-12-06 14:11:35'),(3,'Thanh toán','payment','Các phương thức thanh toán','credit-card',3,'[{\"href\": \"/help/payment-options\", \"name\": \"Tùy Chọn Thanh Toán\"}, {\"href\": \"/gift-card-balance\", \"name\": \"Số Dư Thẻ Quà Tặng\"}]',1,'2025-12-06 14:11:35'),(4,'Đổi trả','returns','Chính sách đổi trả hàng','refresh',4,NULL,1,'2025-12-06 14:11:35'),(5,'Sản phẩm','products','Thông tin về sản phẩm','box',5,'[{\"href\": \"/help/size-guide\", \"name\": \"Hướng Dẫn Chọn Size\"}, {\"href\": \"/help/warranty\", \"name\": \"Chính Sách Bảo Hành\"}]',1,'2025-12-06 14:11:35'),(6,'Đơn Hàng','don-hang',NULL,NULL,0,'[{\"href\": \"/orders\", \"name\": \"Trạng Thái Đơn Hàng\"}, {\"href\": \"/help/shipping-delivery\", \"name\": \"Vận Chuyển Và Giao Hàng\"}, {\"href\": \"/help/returns\", \"name\": \"Trả Hàng\"}, {\"href\": \"/help/order-cancellation\", \"name\": \"Hủy Đơn\"}]',1,'2026-03-21 14:33:02'),(7,'Tài Khoản','tai-khoan',NULL,NULL,0,'[{\"href\": \"/account/settings\", \"name\": \"Quản Lý Tài Khoản\"}, {\"href\": \"/sign-up\", \"name\": \"Đăng Ký Thành Viên\"}]',1,'2026-03-21 14:33:02'),(8,'Liên Hệ','lien-he',NULL,NULL,0,'[{\"href\": \"/help/contact\", \"name\": \"Liên Hệ Chúng Tôi\"}, {\"href\": \"/store\", \"name\": \"Tìm Cửa Hàng\"}]',1,'2026-03-21 14:33:02');
/*!40000 ALTER TABLE `faq_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `faqs`
--

DROP TABLE IF EXISTS `faqs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `faqs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `category_id` bigint unsigned NOT NULL,
  `question` varchar(500) NOT NULL,
  `answer` text NOT NULL,
  `position` int DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `helpful_count` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `category_id` (`category_id`),
  CONSTRAINT `faqs_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `faq_categories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `faqs`
--

LOCK TABLES `faqs` WRITE;
/*!40000 ALTER TABLE `faqs` DISABLE KEYS */;
INSERT INTO `faqs` VALUES (1,1,'Làm thế nào để đặt hàng ?','Bạn có thể đặt hàng trực tuyến qua website của chúng tôi.',1,1,0,'2025-12-06 14:11:35','2026-03-21 07:11:11'),(2,1,'Tôi có thể hủy đơn hàng không ?','Bạn có thể hủy đơn hàng trong vòng 24 giờ sau khi đặt.',2,1,0,'2025-12-06 14:11:35','2026-01-06 08:48:04'),(3,2,'Thời gian giao hàng là bao lâu ?','Thời gian giao hàng tiêu chuẩn là 2–5 ngày làm việc.',1,1,0,'2025-12-06 14:11:35','2026-01-06 08:48:30'),(4,2,'Chi phí vận chuyển là bao nhiêu ?','Phí vận chuyển là 30.000đ cho đơn hàng dưới mức quy định.',2,1,0,'2025-12-06 14:11:35','2026-01-06 08:48:45'),(5,3,'Có những phương thức thanh toán nào ?','Chúng tôi hỗ trợ: Thanh toán khi nhận hàng, chuyển khoản ngân hàng, ví điện tử.',1,1,0,'2025-12-06 14:11:35','2026-01-06 08:49:16'),(6,4,'Chính sách đổi trả như thế nào ?','Sản phẩm được đổi trả trong vòng 30 ngày nếu còn nguyên tem mác.',1,1,0,'2025-12-06 14:11:35','2026-01-06 08:49:40'),(7,5,'Làm sao để kiểm tra sản phẩm chính hãng ?','Tất cả sản phẩm tại TOAN đều là chính hãng, có đầy đủ tem và bảo hành.',1,1,0,'2025-12-06 14:11:35','2026-01-06 08:50:12');
/*!40000 ALTER TABLE `faqs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `flash_sale_items`
--

DROP TABLE IF EXISTS `flash_sale_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `flash_sale_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `flash_sale_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `discount_percentage` decimal(5,2) NOT NULL,
  `flash_price` decimal(12,2) NOT NULL,
  `quantity_limit` int DEFAULT NULL COMMENT 'Total quantity available for flash sale',
  `quantity_sold` int DEFAULT '0',
  `per_user_limit` int DEFAULT '1' COMMENT 'Max quantity per user',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_flash_product` (`flash_sale_id`,`product_id`),
  KEY `flash_sale_id` (`flash_sale_id`),
  KEY `product_id` (`product_id`),
  KEY `idx_sale_product` (`flash_sale_id`,`product_id`),
  KEY `idx_flash_items_deleted` (`deleted_at`),
  CONSTRAINT `flash_sale_items_ibfk_1` FOREIGN KEY (`flash_sale_id`) REFERENCES `flash_sales` (`id`) ON DELETE CASCADE,
  CONSTRAINT `flash_sale_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_flash_sold_not_exceed` CHECK (((`quantity_sold` <= `quantity_limit`) or (`quantity_limit` is null)))
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `flash_sale_items`
--

LOCK TABLES `flash_sale_items` WRITE;
/*!40000 ALTER TABLE `flash_sale_items` DISABLE KEYS */;
INSERT INTO `flash_sale_items` VALUES (1,1,1,48.00,1999000.00,50,12,1,'2026-02-12 11:36:04',NULL),(2,1,2,49.00,1499000.00,100,45,1,'2026-02-12 11:36:04',NULL),(3,1,3,31.00,2419000.00,30,8,1,'2026-02-12 11:36:04',NULL),(4,1,4,52.00,1829000.00,20,15,1,'2026-02-12 11:36:04',NULL),(5,1,5,36.00,3589000.00,10,2,1,'2026-02-12 11:36:04',NULL),(6,2,7,50.00,2927500.00,10,0,1,'2026-02-12 12:21:16',NULL),(15,12,1,30.00,2680300.00,50,5,1,'2026-03-25 00:13:19',NULL),(16,12,2,30.00,2050300.00,50,5,1,'2026-03-25 00:13:19',NULL),(17,12,3,25.00,1759500.00,10,5,1,'2026-03-25 00:13:19',NULL);
/*!40000 ALTER TABLE `flash_sale_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `flash_sales`
--

DROP TABLE IF EXISTS `flash_sales`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `flash_sales` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` text,
  `start_time` timestamp NOT NULL,
  `end_time` timestamp NOT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_deleted_at` (`deleted_at`),
  KEY `idx_active_dates` (`is_active`,`start_time`,`end_time`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `flash_sales`
--

LOCK TABLES `flash_sales` WRITE;
/*!40000 ALTER TABLE `flash_sales` DISABLE KEYS */;
INSERT INTO `flash_sales` VALUES (1,'SIÊU SALE CUỐI TUẦN','Giảm giá cực sốc lên đến 50% cho các sản phẩm TOAN Store hot nhất hiện nay!','2026-02-12 10:36:03','2026-02-13 10:36:03',0,'2026-02-12 11:36:03','2026-03-24 17:57:35',NULL),(2,'toan','toan là toi','2026-02-12 06:00:00','2026-02-19 06:00:00',0,'2026-02-12 12:18:38','2026-03-25 00:35:55','2026-03-24 17:35:56'),(12,'Flash Sale Hôm Nay','Cơ hội vàng để săn giày hiệu giá hời!','2026-06-21 03:21:00','2026-07-25 17:30:00',0,'2026-03-25 00:13:19','2026-06-21 09:20:52',NULL);
/*!40000 ALTER TABLE `flash_sales` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gift_card_lockouts`
--

DROP TABLE IF EXISTS `gift_card_lockouts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `gift_card_lockouts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `ip_address` varchar(45) NOT NULL,
  `card_number_hash` varchar(64) DEFAULT NULL,
  `card_number` varchar(16) DEFAULT NULL,
  `attempt_count` int DEFAULT '1',
  `last_attempt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `lockout_until` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ip_last_attempt` (`ip_address`,`last_attempt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gift_card_lockouts`
--

LOCK TABLES `gift_card_lockouts` WRITE;
/*!40000 ALTER TABLE `gift_card_lockouts` DISABLE KEYS */;
/*!40000 ALTER TABLE `gift_card_lockouts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gift_card_transactions`
--

DROP TABLE IF EXISTS `gift_card_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `gift_card_transactions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `gift_card_id` bigint unsigned NOT NULL,
  `order_id` bigint unsigned DEFAULT NULL,
  `transaction_type` enum('purchase','redeem','refund','adjustment') NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `balance_before` decimal(12,2) NOT NULL,
  `balance_after` decimal(12,2) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `gift_card_id` (`gift_card_id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `gift_card_transactions_ibfk_1` FOREIGN KEY (`gift_card_id`) REFERENCES `gift_cards` (`id`) ON DELETE CASCADE,
  CONSTRAINT `gift_card_transactions_ibfk_2` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gift_card_transactions`
--

LOCK TABLES `gift_card_transactions` WRITE;
/*!40000 ALTER TABLE `gift_card_transactions` DISABLE KEYS */;
INSERT INTO `gift_card_transactions` VALUES (2,3,NULL,'purchase',100000.00,0.00,100000.00,'Khởi tạo thẻ quà tặng bởi quản trị viên','2026-06-22 01:45:42'),(3,3,3,'redeem',100000.00,100000.00,0.00,'Thanh toán đơn NK1782557317864_B0A493','2026-06-27 10:48:37'),(4,4,NULL,'purchase',1000000.00,0.00,1000000.00,'Khởi tạo thẻ quà tặng bởi quản trị viên','2026-06-28 16:16:39');
/*!40000 ALTER TABLE `gift_card_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gift_cards`
--

DROP TABLE IF EXISTS `gift_cards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `gift_cards` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `card_number_hash` varchar(64) NOT NULL,
  `card_number_last4` char(4) NOT NULL,
  `card_number_encrypted` text,
  `pin` varchar(255) NOT NULL,
  `initial_balance` decimal(12,2) NOT NULL DEFAULT '0.00',
  `current_balance` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency` varchar(10) DEFAULT 'VND',
  `status` enum('active','inactive','expired','used','locked') DEFAULT 'active',
  `failed_attempts` int DEFAULT '0',
  `purchased_by` bigint unsigned DEFAULT NULL,
  `purchased_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_card_number_hash` (`card_number_hash`),
  KEY `purchased_by` (`purchased_by`),
  KEY `idx_gift_cards_status` (`status`),
  KEY `idx_gift_deleted_at` (`deleted_at`),
  CONSTRAINT `gift_cards_ibfk_1` FOREIGN KEY (`purchased_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gift_cards`
--

LOCK TABLES `gift_cards` WRITE;
/*!40000 ALTER TABLE `gift_cards` DISABLE KEYS */;
INSERT INTO `gift_cards` VALUES (3,'7b9918e1cd0bd700a8ef0167b372633b48ab89d4745dd826b7693540d8c9cf1f','5364','120f2b412f80904fd6eb79a5fa354984:bf9eecbb73f7994b9de8a323f8962809:aaa1d5263a804d5a0253272c0312a789','ebeef231bdab70bfce0be5731fd88c8f:acf29ff140feb621b033affd113dc15e:39c1a90c',100000.00,0.00,'VND','used',0,NULL,NULL,'2026-06-30 00:00:00','2026-06-22 01:45:42','2026-06-27 10:48:37',NULL),(4,'4e0f46d5958c8a2df8148f3e6e281daada74f3e73a7d3720556fe0ece327f725','1213','7f25f9640de0506986870a38ca521747:0226161883bb33f801217a4de21711ee:23edb99c55b42ab8ae66f21200ea7b5b','24d72165f420b3792186d024cb356a2b:351cb3c36fddf8efbe1e96921e54cd57:b76536ae',1000000.00,1000000.00,'VND','active',0,NULL,NULL,'2026-12-12 00:00:00','2026-06-28 16:16:39','2026-06-28 16:16:39',NULL);
/*!40000 ALTER TABLE `gift_cards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory`
--

DROP TABLE IF EXISTS `inventory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_variant_id` bigint unsigned NOT NULL,
  `warehouse_id` bigint unsigned NOT NULL,
  `quantity` int NOT NULL DEFAULT '0',
  `reserved` int NOT NULL DEFAULT '0' COMMENT 'Items in pending orders',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `low_stock_threshold` int DEFAULT '10',
  `allow_backorder` tinyint DEFAULT '0',
  `expected_restock_date` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unq_variant_warehouse` (`product_variant_id`,`warehouse_id`),
  KEY `idx_variant` (`product_variant_id`),
  KEY `idx_quantity` (`quantity`),
  KEY `idx_warehouse_quantity` (`warehouse_id`,`quantity`),
  KEY `idx_quantity_reserved` (`quantity`,`reserved`),
  CONSTRAINT `fk_inventory_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`),
  CONSTRAINT `inventory_ibfk_1` FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_inventory_backorder_logic` CHECK ((((`allow_backorder` = 0) and (`quantity` >= 0)) or (`allow_backorder` = 1))),
  CONSTRAINT `chk_inventory_quantity_non_negative` CHECK ((`quantity` >= 0)),
  CONSTRAINT `chk_inventory_reserved_non_negative` CHECK ((`reserved` >= 0)),
  CONSTRAINT `chk_inventory_reserved_not_exceed` CHECK ((`reserved` <= `quantity`))
) ENGINE=InnoDB AUTO_INCREMENT=128 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory`
--

LOCK TABLES `inventory` WRITE;
/*!40000 ALTER TABLE `inventory` DISABLE KEYS */;
INSERT INTO `inventory` VALUES (1,1,1,49,0,'2026-02-13 07:03:50',10,0,NULL),(2,2,1,45,0,'2026-02-13 07:03:50',10,0,NULL),(3,3,1,57,0,'2026-06-19 12:30:26',10,0,NULL),(4,4,1,55,0,'2026-02-13 07:03:50',10,0,NULL),(5,5,1,22,0,'2026-03-02 03:03:17',10,0,NULL),(6,6,1,40,0,'2026-02-13 07:03:50',10,0,NULL),(7,7,1,29,0,'2026-02-14 02:47:45',10,0,NULL),(8,8,1,20,0,'2026-02-13 07:03:50',10,0,NULL),(9,9,1,55,0,'2026-02-13 07:03:50',10,0,NULL),(10,10,1,50,0,'2026-02-13 07:03:50',10,0,NULL),(11,11,1,60,0,'2026-03-02 03:03:17',10,0,NULL),(12,12,1,60,0,'2026-02-13 07:03:50',10,0,NULL),(13,13,1,55,0,'2026-02-13 07:03:50',10,0,NULL),(14,14,1,45,0,'2026-02-13 07:03:50',10,0,NULL),(15,15,1,34,0,'2026-03-02 03:03:17',10,0,NULL),(16,16,1,15,0,'2026-03-02 03:03:17',10,0,NULL),(17,17,1,40,0,'2026-02-13 07:03:50',10,0,NULL),(18,18,1,34,0,'2026-06-27 10:49:48',10,0,NULL),(19,19,1,49,0,'2026-06-27 23:35:44',10,0,NULL),(20,20,1,45,0,'2026-02-13 07:03:50',10,0,NULL),(21,21,1,40,0,'2026-02-13 07:03:50',10,0,NULL),(22,22,1,30,0,'2026-02-13 07:03:50',10,0,NULL),(23,23,1,25,0,'2026-06-27 23:35:25',10,0,NULL),(24,24,1,15,0,'2026-02-13 07:03:50',10,0,NULL),(25,25,1,30,0,'2026-02-13 07:03:50',10,0,NULL),(26,26,1,24,0,'2026-03-02 03:03:17',10,0,NULL),(27,27,1,35,0,'2026-02-13 07:03:50',10,0,NULL),(28,28,1,30,0,'2026-02-13 07:03:50',10,0,NULL),(29,29,1,25,0,'2026-02-13 07:03:50',10,0,NULL),(30,30,1,20,0,'2026-02-13 07:03:50',10,0,NULL),(31,31,1,15,0,'2026-02-13 07:03:50',10,0,NULL),(32,32,1,10,0,'2026-02-13 07:03:50',10,0,NULL),(33,33,1,20,0,'2026-02-13 07:03:50',10,0,NULL),(34,34,1,18,0,'2026-02-13 07:03:50',10,0,NULL),(35,35,1,30,0,'2026-06-28 11:26:57',10,0,NULL),(36,36,1,22,0,'2026-02-13 07:03:50',10,0,NULL),(37,37,1,20,0,'2026-02-13 07:03:50',10,0,NULL),(38,38,1,15,0,'2026-02-13 07:03:50',10,0,NULL),(39,39,1,10,0,'2026-02-13 07:03:50',10,0,NULL),(40,40,1,0,0,'2026-02-13 07:03:50',10,0,NULL),(41,41,1,35,0,'2026-02-13 07:03:50',10,0,NULL),(42,42,1,31,0,'2026-03-02 03:03:17',10,0,NULL),(43,43,1,40,0,'2026-02-13 07:03:50',10,0,NULL),(44,44,1,38,0,'2026-02-13 07:03:50',10,0,NULL),(45,45,1,35,0,'2026-02-13 07:03:50',10,0,NULL),(46,46,1,28,0,'2026-02-13 07:03:50',10,0,NULL),(47,47,1,22,0,'2026-02-13 07:03:50',10,0,NULL),(48,48,1,18,0,'2026-02-13 07:03:50',10,0,NULL),(49,64,1,15,0,'2026-02-13 07:03:50',10,0,NULL),(50,65,1,20,0,'2026-02-13 07:03:50',10,0,NULL),(51,66,1,20,0,'2026-02-13 07:03:50',10,0,NULL),(52,67,1,30,0,'2026-02-13 07:03:50',10,0,NULL),(53,68,1,49,0,'2026-06-27 10:49:48',10,0,NULL),(64,41,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(65,42,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(66,43,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(67,44,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(68,45,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(69,46,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(70,47,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(71,48,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(72,9,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(73,10,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(74,11,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(75,12,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(76,13,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(77,14,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(78,15,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(79,16,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(80,17,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(81,18,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(82,19,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(83,20,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(84,21,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(85,22,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(86,23,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(87,24,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(88,1,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(89,2,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(90,3,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(91,4,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(92,5,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(93,6,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(94,7,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(95,8,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(96,25,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(97,26,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(98,27,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(99,28,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(100,29,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(101,30,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(102,31,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(103,32,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(104,33,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(105,34,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(106,35,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(107,36,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(108,37,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(109,38,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(110,39,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(111,40,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(112,64,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(113,65,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(114,66,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(115,67,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(116,68,2,0,0,'2026-03-08 14:17:00',10,0,NULL),(127,78,1,10,0,'2026-06-21 03:36:04',10,0,NULL);
/*!40000 ALTER TABLE `inventory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_logs`
--

DROP TABLE IF EXISTS `inventory_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `inventory_id` bigint unsigned NOT NULL,
  `admin_id` bigint unsigned DEFAULT NULL,
  `quantity_change` int NOT NULL COMMENT 'Positive for additions, negative for subtractions',
  `reason` varchar(255) DEFAULT NULL COMMENT 'e.g., "order_placed", "order_cancelled", "restock", "damaged"',
  `reference_id` varchar(100) DEFAULT NULL COMMENT 'order_id, purchase_order_id, etc.',
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_inventory` (`inventory_id`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_inventory_logs_time` (`inventory_id`,`created_at` DESC),
  CONSTRAINT `inventory_logs_ibfk_1` FOREIGN KEY (`inventory_id`) REFERENCES `inventory` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_logs`
--

LOCK TABLES `inventory_logs` WRITE;
/*!40000 ALTER TABLE `inventory_logs` DISABLE KEYS */;
INSERT INTO `inventory_logs` VALUES (1,127,1,69,'init',NULL,'Initial stock entry','2026-06-21 03:35:29'),(2,127,1,-59,'adjustment',NULL,NULL,'2026-06-21 03:36:04'),(3,127,1,0,'adjustment',NULL,NULL,'2026-06-21 03:36:32'),(4,35,1,6,'adjustment',NULL,NULL,'2026-06-28 11:26:57');
/*!40000 ALTER TABLE `inventory_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_transfers`
--

DROP TABLE IF EXISTS `inventory_transfers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_transfers` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `from_warehouse_id` bigint unsigned NOT NULL,
  `to_warehouse_id` bigint unsigned NOT NULL,
  `product_variant_id` bigint unsigned NOT NULL,
  `quantity` int NOT NULL,
  `status` enum('pending','approved','in_transit','completed','cancelled') DEFAULT 'pending',
  `requested_by` bigint unsigned DEFAULT NULL,
  `approved_by` bigint unsigned DEFAULT NULL,
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `completed_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_transfers_requested_by` (`requested_by`),
  KEY `fk_transfers_approved_by` (`approved_by`),
  KEY `fk_transfers_from_warehouse` (`from_warehouse_id`),
  KEY `fk_transfers_to_warehouse` (`to_warehouse_id`),
  KEY `fk_transfers_variant` (`product_variant_id`),
  CONSTRAINT `fk_transfers_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_transfers_from_warehouse` FOREIGN KEY (`from_warehouse_id`) REFERENCES `warehouses` (`id`),
  CONSTRAINT `fk_transfers_requested_by` FOREIGN KEY (`requested_by`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_transfers_to_warehouse` FOREIGN KEY (`to_warehouse_id`) REFERENCES `warehouses` (`id`),
  CONSTRAINT `fk_transfers_variant` FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_transfers`
--

LOCK TABLES `inventory_transfers` WRITE;
/*!40000 ALTER TABLE `inventory_transfers` DISABLE KEYS */;
/*!40000 ALTER TABLE `inventory_transfers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ip_blocklist`
--

DROP TABLE IF EXISTS `ip_blocklist`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ip_blocklist` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `ip_address` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_permanent` tinyint DEFAULT '0',
  `blocked_until` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ip_address` (`ip_address`),
  KEY `idx_blocked_until` (`blocked_until`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ip_blocklist`
--

LOCK TABLES `ip_blocklist` WRITE;
/*!40000 ALTER TABLE `ip_blocklist` DISABLE KEYS */;
/*!40000 ALTER TABLE `ip_blocklist` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_applications`
--

DROP TABLE IF EXISTS `job_applications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_applications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `job_id` int DEFAULT NULL,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `resume_url` text COLLATE utf8mb4_unicode_ci,
  `cover_letter` text COLLATE utf8mb4_unicode_ci,
  `status` enum('pending','reviewed','interviewed','accepted','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_applications`
--

LOCK TABLES `job_applications` WRITE;
/*!40000 ALTER TABLE `job_applications` DISABLE KEYS */;
INSERT INTO `job_applications` VALUES (1,1,'n','thanhtoan06092004@gmail.com','0869426904','5-Trang bìa Thực tập.doc','ok','pending','2026-06-28 06:44:03'),(2,2,'dang thanh toan ','thanhtoan06092004@gmail.com','0869426904','/api/uploads/careers/1782661497265_ceo.jpg','ok','accepted','2026-06-28 15:44:57');
/*!40000 ALTER TABLE `job_applications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_positions`
--

DROP TABLE IF EXISTS `job_positions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_positions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `department` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `location` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` enum('Full-time','Part-time','Remote','Hybrid') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Full-time',
  `status` enum('active','closed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `description` text COLLATE utf8mb4_unicode_ci,
  `requirements` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_positions`
--

LOCK TABLES `job_positions` WRITE;
/*!40000 ALTER TABLE `job_positions` DISABLE KEYS */;
INSERT INTO `job_positions` VALUES (2,'Backend Developer ','Công Nghệ','TP. Hồ Chí Minh','Full-time','active','ok','ok','2026-06-28 15:42:36','2026-06-28 15:42:36');
/*!40000 ALTER TABLE `job_positions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `media`
--

DROP TABLE IF EXISTS `media`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `media` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `file_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_size` int DEFAULT NULL,
  `mime_type` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `width` int DEFAULT NULL,
  `height` int DEFAULT NULL,
  `alt_text` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `folder` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'general',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `file_path` (`file_path`),
  KEY `idx_media_path` (`file_path`),
  KEY `idx_media_created` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `media`
--

LOCK TABLES `media` WRITE;
/*!40000 ALTER TABLE `media` DISABLE KEYS */;
INSERT INTO `media` VALUES (2,'ceo.jpg','https://res.cloudinary.com/dbhfn2hqs/image/upload/v1781861016/toan-store/banners/ym4qw4iz88rigl4qkz05.jpg',93010,'image/jpeg',761,1158,'ceo','banners','2026-06-19 09:23:39','2026-06-19 09:23:39'),(3,'gplx.jpg','https://res.cloudinary.com/dbhfn2hqs/image/upload/v1782012448/toan-store/products/j1rpx6kdyrpwx9af0qna.jpg',782172,'image/jpeg',2556,1607,'gplx','products','2026-06-21 03:27:30','2026-06-21 03:27:30');
/*!40000 ALTER TABLE `media` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `menu_items`
--

DROP TABLE IF EXISTS `menu_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `menu_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `parent_id` bigint unsigned DEFAULT NULL,
  `location` varchar(100) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `title_en` varchar(255) DEFAULT NULL,
  `href` varchar(500) DEFAULT NULL,
  `icon` varchar(100) DEFAULT NULL,
  `display_order` int DEFAULT '0',
  `is_active` tinyint DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=89 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `menu_items`
--

LOCK TABLES `menu_items` WRITE;
/*!40000 ALTER TABLE `menu_items` DISABLE KEYS */;
INSERT INTO `menu_items` VALUES (57,NULL,'header','Mới','New','/categories?sort=newest',NULL,1,1,'2026-03-23 03:08:45'),(58,NULL,'header','Nam','Men','/men',NULL,2,1,'2026-03-23 03:08:45'),(59,NULL,'header','Nữ','Women','/women',NULL,3,1,'2026-03-23 03:08:45'),(60,NULL,'header','Trẻ Em','Kids','/kids',NULL,4,1,'2026-03-23 03:08:45'),(61,NULL,'header','Jordan','Jordan','/categories?sport=basketball',NULL,5,1,'2026-03-23 03:08:45'),(62,NULL,'header','Thể Thao','Sports','/categories?sport=running',NULL,6,1,'2026-03-23 03:08:45'),(63,NULL,'header','Tin Tức','News','/news',NULL,7,1,'2026-03-23 03:08:45'),(64,NULL,'footer_main','TÌM CỬA HÀNG','FIND A STORE','/store',NULL,1,1,'2026-03-23 03:08:45'),(65,NULL,'footer_main','TRỞ THÀNH THÀNH VIÊN','BECOME A MEMBER','/sign-up',NULL,2,1,'2026-03-23 03:08:45'),(66,NULL,'footer_main','VỀ TOAN STORE','ABOUT TOAN STORE','/about',NULL,3,1,'2026-03-23 03:08:45'),(67,NULL,'footer_main','GỬI PHẢN HỒI','SEND FEEDBACK','/help/contact',NULL,4,1,'2026-03-23 03:08:45'),(68,NULL,'footer_help','Trạng thái đơn hàng','Order Status','/orders',NULL,1,1,'2026-03-23 03:08:45'),(69,NULL,'footer_help','Vận chuyển & Giao hàng','Shipping & Delivery','/help/shipping-delivery',NULL,2,1,'2026-03-23 03:08:45'),(70,NULL,'footer_help','Trả hàng','Returns','/help/returns',NULL,3,1,'2026-03-23 03:08:45'),(71,NULL,'footer_help','Hủy đơn','Order Cancellation','/help/order-cancellation',NULL,4,1,'2026-03-23 03:08:45'),(72,NULL,'footer_help','Tùy chọn thanh toán','Payment Options','/help/payment-options',NULL,5,1,'2026-03-23 03:08:45'),(73,NULL,'footer_help','Mã giảm giá','Vouchers','/vouchers',NULL,6,1,'2026-03-23 03:08:45'),(74,NULL,'footer_help','Số dư thẻ quà tặng','Gift Card Balance','/gift-card-balance',NULL,7,1,'2026-03-23 03:08:45'),(75,NULL,'footer_help','Liên hệ chúng tôi','Contact Us','/help/contact',NULL,8,1,'2026-03-23 03:08:45'),(76,NULL,'footer_company','Tin tức','News','/news',NULL,1,1,'2026-03-23 03:08:45'),(77,NULL,'footer_company','Nghề nghiệp','Careers','/careers',NULL,2,1,'2026-03-23 03:08:45'),(78,NULL,'footer_company','Nhà đầu tư','Investors','/investors',NULL,3,1,'2026-03-23 03:08:45'),(79,NULL,'footer_company','Mục đích','Purpose','/purpose',NULL,4,1,'2026-03-23 03:08:45'),(80,NULL,'footer_company','Tính bền vững','Sustainability','/sustainability',NULL,5,1,'2026-03-23 03:08:45'),(81,NULL,'footer_promos','Học sinh','Students','/promo/student',NULL,1,1,'2026-03-23 03:08:45'),(82,NULL,'footer_promos','Giáo viên','Teachers','/promo/teacher',NULL,2,1,'2026-03-23 03:08:45'),(83,NULL,'footer_promos','Sinh nhật','Birthday','/promo/birthday',NULL,3,1,'2026-03-23 03:08:45'),(84,NULL,'footer_bottom','Hướng dẫn','Guides','/guides',NULL,1,1,'2026-03-23 03:08:45'),(85,NULL,'footer_bottom','Điều khoản bán hàng','Terms of Sale','/terms',NULL,2,1,'2026-03-23 03:08:45'),(86,NULL,'footer_bottom','Điều khoản sử dụng','Terms of Use','/terms-of-use',NULL,3,1,'2026-03-23 03:08:45'),(87,NULL,'footer_bottom','Chính sách bảo mật','Privacy Policy','/privacy-policy',NULL,4,1,'2026-03-23 03:08:45'),(88,NULL,'footer_bottom','Trách nhiệm xã hội','CSR','/csr',NULL,5,1,'2026-03-23 03:08:45');
/*!40000 ALTER TABLE `menu_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `news`
--

DROP TABLE IF EXISTS `news`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `news` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `excerpt` text,
  `content` longtext NOT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `category` varchar(100) DEFAULT NULL,
  `author_id` bigint unsigned DEFAULT '1',
  `published_at` timestamp NULL DEFAULT NULL,
  `is_published` tinyint(1) DEFAULT '0',
  `views` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  KEY `author_id` (`author_id`),
  KEY `idx_news_published` (`is_published`),
  KEY `idx_news_published_at` (`published_at`),
  CONSTRAINT `fk_news_admin_author` FOREIGN KEY (`author_id`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `news`
--

LOCK TABLES `news` WRITE;
/*!40000 ALTER TABLE `news` DISABLE KEYS */;
INSERT INTO `news` VALUES (4,'test','test','testtttt','ok','https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRcnmPjlYmSJ_6XQuDtPBqNkC79c7dF91rfIg&s','Sản Phẩm',1,'2026-06-20 13:09:44',1,18,'2026-06-20 08:38:24','2026-06-30 00:27:47');
/*!40000 ALTER TABLE `news` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `news_comment_likes`
--

DROP TABLE IF EXISTS `news_comment_likes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `news_comment_likes` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `comment_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_comment_user` (`comment_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `news_comment_likes_ibfk_1` FOREIGN KEY (`comment_id`) REFERENCES `news_comments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `news_comment_likes_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `news_comment_likes`
--

LOCK TABLES `news_comment_likes` WRITE;
/*!40000 ALTER TABLE `news_comment_likes` DISABLE KEYS */;
INSERT INTO `news_comment_likes` VALUES (2,2,1,'2026-03-01 04:48:59');
/*!40000 ALTER TABLE `news_comment_likes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `news_comments`
--

DROP TABLE IF EXISTS `news_comments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `news_comments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `news_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `parent_id` bigint unsigned DEFAULT NULL,
  `comment` text NOT NULL,
  `status` enum('pending','approved','rejected') DEFAULT 'approved',
  `likes_count` int DEFAULT '0',
  `is_edited` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `idx_news_id` (`news_id`),
  KEY `idx_status` (`status`),
  KEY `idx_parent_id` (`parent_id`),
  CONSTRAINT `fk_news_comments_parent` FOREIGN KEY (`parent_id`) REFERENCES `news_comments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `news_comments_ibfk_1` FOREIGN KEY (`news_id`) REFERENCES `news` (`id`) ON DELETE CASCADE,
  CONSTRAINT `news_comments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `news_comments`
--

LOCK TABLES `news_comments` WRITE;
/*!40000 ALTER TABLE `news_comments` DISABLE KEYS */;
INSERT INTO `news_comments` VALUES (1,4,1,NULL,'ok','approved',0,0,'2026-06-20 23:52:04','2026-06-20 23:52:04'),(2,4,1,1,'ko','approved',0,0,'2026-06-20 23:52:20','2026-06-20 23:52:20');
/*!40000 ALTER TABLE `news_comments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `newsletter_campaigns`
--

DROP TABLE IF EXISTS `newsletter_campaigns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `newsletter_campaigns` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `recipient_count` int DEFAULT '0',
  `sent_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `admin_id` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_newsletter_campaign_sent_at` (`sent_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `newsletter_campaigns`
--

LOCK TABLES `newsletter_campaigns` WRITE;
/*!40000 ALTER TABLE `newsletter_campaigns` DISABLE KEYS */;
INSERT INTO `newsletter_campaigns` VALUES (1,'giới thiệu về sản phẩm mới','TOAN Store: Khám phá ngay - giới thiệu về sản phẩm mới!','Xin chào {name},\n\nChúng tôi xin thông báo về chiến dịch mới: giới thiệu về sản phẩm mới.\n\nĐừng bỏ lỡ các ưu đãi mới nhất từ TOAN Store nhé!',1,'2026-06-20 13:17:39',NULL);
/*!40000 ALTER TABLE `newsletter_campaigns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `newsletter_subscriptions`
--

DROP TABLE IF EXISTS `newsletter_subscriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `newsletter_subscriptions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(255) DEFAULT '***',
  `email_hash` varchar(64) DEFAULT NULL,
  `email_encrypted` text,
  `is_encrypted` tinyint(1) DEFAULT '0',
  `name` varchar(255) DEFAULT NULL,
  `status` enum('active','unsubscribed','bounced') DEFAULT 'active',
  `user_id` bigint unsigned DEFAULT NULL,
  `subscribed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `unsubscribed_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_news_email_hash` (`email_hash`),
  KEY `user_id` (`user_id`),
  KEY `idx_email` (`email`),
  CONSTRAINT `newsletter_subscriptions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `newsletter_subscriptions`
--

LOCK TABLES `newsletter_subscriptions` WRITE;
/*!40000 ALTER TABLE `newsletter_subscriptions` DISABLE KEYS */;
INSERT INTO `newsletter_subscriptions` VALUES (1,'***','c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080','3578a57b769d3f7b90bc61311b4d8cc5:7fc8fcc733a1edfa220a8d666b92d5a8:fe605b4172f9518130c590e52e8acb053b803c5ce7e970a07ddee3',1,NULL,'active',NULL,'2026-06-16 04:02:03',NULL);
/*!40000 ALTER TABLE `newsletter_subscriptions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `type` enum('order','social','promo','system') NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `link` varchar(255) DEFAULT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `link_url` varchar(500) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_read` (`user_id`,`is_read`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_user_type_read` (`user_id`,`type`,`is_read`),
  KEY `idx_user_unread_created` (`user_id`,`is_read`,`created_at` DESC),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned DEFAULT NULL,
  `product_variant_id` bigint unsigned DEFAULT NULL,
  `inventory_id` bigint unsigned DEFAULT NULL,
  `product_name` varchar(500) NOT NULL,
  `sku` varchar(200) DEFAULT NULL,
  `size` varchar(10) DEFAULT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `unit_price` decimal(12,2) NOT NULL,
  `cost_price` decimal(12,2) DEFAULT '0.00',
  `total_price` decimal(12,2) NOT NULL,
  `flash_sale_item_id` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `product_id` (`product_id`),
  KEY `fk_order_items_variant` (`product_variant_id`),
  KEY `flash_sale_item_id` (`flash_sale_item_id`),
  KEY `idx_product_variant` (`product_id`,`product_variant_id`),
  KEY `idx_inventory_order` (`inventory_id`,`order_id`),
  CONSTRAINT `fk_order_items_inventory` FOREIGN KEY (`inventory_id`) REFERENCES `inventory` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_order_items_variant` FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`) ON DELETE SET NULL,
  CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL,
  CONSTRAINT `order_items_ibfk_3` FOREIGN KEY (`flash_sale_item_id`) REFERENCES `flash_sale_items` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (1,1,1,3,3,'Nike Air Max 270','NK-AM270-BLK-40','40',1,3829000.00,0.00,3829000.00,NULL,'2026-06-16 01:43:12','2026-06-16 01:43:12',NULL),(2,2,1,3,3,'Nike Air Max 270','NK-AM270-BLK-40','40',1,3829000.00,0.00,3829000.00,NULL,'2026-06-16 06:38:08','2026-06-16 06:38:08',NULL),(3,3,7,68,53,'Nike Mercurial Vapor 16 Elite','NK-MERC-VAP-42','42',1,5855000.00,0.00,5855000.00,NULL,'2026-06-27 10:48:37','2026-06-27 10:48:37',NULL),(4,3,3,18,18,'Nike Pegasus 40','NK-PEG40-39','39',1,3519000.00,0.00,3519000.00,NULL,'2026-06-27 10:48:37','2026-06-27 10:48:37',NULL),(5,4,3,19,19,'Nike Pegasus 40','NK-PEG40-40','40',1,3519000.00,0.00,3519000.00,NULL,'2026-06-27 13:18:19','2026-06-27 13:18:19',NULL),(6,5,3,23,23,'Nike Pegasus 40','NK-PEG40-44','44',2,3519000.00,0.00,7038000.00,NULL,'2026-06-27 15:00:41','2026-06-27 15:00:41',NULL),(7,6,5,35,35,'Air Jordan 4 Retro','JD-J4-WHT-40','40',1,5589000.00,0.00,5589000.00,NULL,'2026-06-28 01:17:29','2026-06-28 01:17:29',NULL);
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_number` varchar(100) NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `subtotal` decimal(12,2) NOT NULL DEFAULT '0.00',
  `shipping_fee` decimal(12,2) DEFAULT '0.00',
  `discount` decimal(12,2) DEFAULT '0.00',
  `promotion_code` varchar(50) DEFAULT NULL,
  `promotion_type` enum('voucher','coupon','none') DEFAULT 'none',
  `coupon_id` bigint unsigned DEFAULT NULL,
  `voucher_id` bigint unsigned DEFAULT NULL,
  `voucher_discount` decimal(12,2) DEFAULT '0.00',
  `giftcard_discount` decimal(12,2) DEFAULT '0.00',
  `giftcard_id` bigint unsigned DEFAULT NULL COMMENT 'FK to gift_cards.id. Replaces plaintext giftcard_number.',
  `membership_discount` decimal(12,2) DEFAULT '0.00',
  `tax` decimal(12,2) DEFAULT '0.00',
  `total` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency` varchar(10) DEFAULT 'VND',
  `shipping_address_snapshot` json DEFAULT NULL,
  `status` enum('pending','pending_payment_confirmation','payment_received','confirmed','processing','shipped','delivered','cancelled','refunded') NOT NULL DEFAULT 'pending',
  `placed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `payment_method` varchar(50) DEFAULT 'cod',
  `payment_status` enum('pending','paid','failed','refunded') DEFAULT 'pending',
  `tracking_number` varchar(100) DEFAULT NULL,
  `carrier` varchar(100) DEFAULT NULL,
  `shipped_at` timestamp NULL DEFAULT NULL,
  `delivered_at` timestamp NULL DEFAULT NULL,
  `payment_confirmed_at` timestamp NULL DEFAULT NULL,
  `cancelled_at` timestamp NULL DEFAULT NULL COMMENT 'Timestamp khi đơn hàng bị hủy (status → cancelled)',
  `notes` text,
  `has_gift_wrapping` tinyint(1) DEFAULT '0',
  `gift_wrap_cost` decimal(12,2) DEFAULT '0.00',
  `survey_sent` tinyint(1) DEFAULT '0',
  `is_encrypted` tinyint(1) DEFAULT '0',
  `phone` varchar(20) DEFAULT '***',
  `email` varchar(255) DEFAULT '***',
  `email_hash` varchar(64) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_number` (`order_number`),
  KEY `user_id` (`user_id`),
  KEY `idx_is_encrypted` (`is_encrypted`),
  KEY `idx_user_status_placed` (`user_id`,`status`,`placed_at` DESC),
  KEY `idx_status_placed` (`status`,`placed_at` DESC),
  KEY `idx_tracking_carrier` (`tracking_number`,`carrier`),
  KEY `idx_orders_voucher_code` (`promotion_code`),
  KEY `idx_orders_payment_method` (`payment_method`),
  KEY `fk_orders_giftcard_id` (`giftcard_id`),
  KEY `idx_orders_placed_at` (`placed_at`),
  KEY `idx_orders_cancelled_at` (`cancelled_at`),
  KEY `idx_orders_coupon_id` (`coupon_id`),
  KEY `idx_orders_voucher_id` (`voucher_id`),
  KEY `idx_order_email_hash` (`email_hash`),
  CONSTRAINT `fk_orders_coupon_id` FOREIGN KEY (`coupon_id`) REFERENCES `coupons` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_giftcard_id` FOREIGN KEY (`giftcard_id`) REFERENCES `gift_cards` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_voucher_id` FOREIGN KEY (`voucher_id`) REFERENCES `vouchers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES (1,'NK1781574192081_BE714C',1,3829000.00,0.00,0.00,NULL,'none',NULL,NULL,0.00,0.00,NULL,0.00,382900.00,4211900.00,'VND','{\"city\": \"TP. Hồ Chí Minh\", \"name\": \"Toan Dang\", \"ward\": \"Xuan Thoi Son\", \"email\": \"d4d8e818077cc1225916702faba6e3e3:f0b676c23268eb056de835c274f202a9:f170de2f18ea242b660431855e170c82256997f59a07b78e37c377\", \"phone\": \"32ed100c800b410f7cc59ff3ab5028a8:7f5367c904ab1ce9f68c6fc61deabd16:27d128e0499180eec3bf\", \"address\": \"eaccc0eb1df026585c2b3bbb7769b4db:052794a3108ba7d92007e048ce9d89f5:e6750557d5\", \"district\": \"Hoc Mon\"}','delivered','2026-06-16 01:43:12','2026-06-21 22:36:07','bank_transfer','paid',NULL,NULL,'2026-06-19 11:09:49','2026-06-19 11:09:51','2026-06-19 11:09:38',NULL,NULL,0,0.00,0,1,'***','***','c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080','2026-06-16 01:43:12'),(2,'NK1781591888561_E1B80B',1,3829000.00,0.00,0.00,NULL,'none',NULL,NULL,0.00,0.00,NULL,0.00,382900.00,4211900.00,'VND','{\"city\": \"ho chi minh\", \"name\": \"toan\", \"ward\": \"700000\", \"email\": \"965befd9cd6d27e49d64f5d197ce9de1:060e6d780112e30e470368a6684cc164:8dd2edf2241ffc11c7afb20ef79d5d3bf97a2db49a18a56fb217f4\", \"phone\": \"13c256512a611ba36293d70eb9744465:b86ca4ccbb0f6cf3da0e96354e4de699:fa0752df7c6d9a3efe0f\", \"address\": \"45b983a2016b0147261fa436ecef2e7d:7f6d583a7cacd522a8736a5d6a45f241:3fff3e1f2a\", \"district\": \"hoc mon\"}','delivered','2026-06-16 06:38:09','2026-06-21 15:44:06','bank_transfer','paid',NULL,NULL,'2026-06-21 15:42:34','2026-06-21 15:44:06','2026-06-19 12:30:26',NULL,'\n[Xác nhận thanh toán] SĐT: 0869426904, Số tiền: 4.211.900 ₫, Ảnh: https://res.cloudinary.com/dbhfn2hqs/image/upload/v1781592067/toan-store/payment-proofs/apayfl0tfv4gtxeldqvc.jpg',0,0.00,0,1,'***','***','c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080','2026-06-16 06:38:08'),(3,'NK1782557317864_B0A493',1,9374000.00,0.00,1456100.00,'BCBC','coupon',1,NULL,50000.00,100000.00,3,1406100.00,937400.00,8755300.00,'VND','{\"city\": \"ho chi minh\", \"name\": \"toan\", \"ward\": \"700000\", \"email\": \"a493ddf169d6c3f2f1b251d03dcae5d1:1e0c2500d51c2d45339f8105dee9f8f7:c86602c30748a1934178ab0ef6893157a09e44d99f4637b8b0431c\", \"phone\": \"a29f41b51d72f38bf648815efbc22f94:b58c9116b76e42ac4d031404b7bcaf8b:09185edc864cc6d5fd31\", \"address\": \"f381780160cf3f8c4ec6084ac1cb6e0c:d60d7d7a3f4d00563690476494482b2d:7c1795aaeb\", \"district\": \"hoc mon\"}','delivered','2026-06-27 10:48:38','2026-06-27 10:50:21','bank_transfer','paid',NULL,NULL,'2026-06-27 10:50:13','2026-06-27 10:50:21','2026-06-27 10:49:48',NULL,NULL,0,0.00,0,1,'***','***','c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080','2026-06-27 10:48:37'),(4,'NK1782566299698_0F4997',1,3519000.00,0.00,527850.00,NULL,'none',NULL,NULL,0.00,0.00,NULL,527850.00,351900.00,3343050.00,'VND','{\"city\": \"ho chi minh\", \"name\": \"toan\", \"ward\": \"700000\", \"email\": \"802d27452941e6fcad6b671b06a7b7f4:2a5c4aeecc3600768a5b5a4bd49102d6:33ff56b411a6fbdd5ef1dd552b3d6afac6f9834570560e6d20c92e\", \"phone\": \"d3bd0c6dad254f6bb8f225835c4f0f84:7142c0635029e667efb8f532ae8eddfd:296fdf78062d067dade9\", \"address\": \"291f3a3d8cd78a5f100c3205fcc7c375:41d81e5d239987fa18ad57182a2b0cbf:a514fa11c3\", \"district\": \"hoc mon\"}','cancelled','2026-06-27 13:18:20','2026-06-27 23:35:44','cod','pending',NULL,NULL,NULL,NULL,NULL,'2026-06-27 23:35:45',NULL,0,0.00,0,1,'***','***','c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080','2026-06-27 13:18:19'),(5,'NK1782572441835_0A8426',1,7038000.00,0.00,1055700.00,NULL,'none',NULL,NULL,0.00,0.00,NULL,1055700.00,703800.00,6686100.00,'VND','{\"city\": \"ho chi minh\", \"name\": \"toan\", \"ward\": \"700000\", \"email\": \"368ce47757e280d2b3784b79d736a76e:9b93d4dab6a2c7e4812137c63f2c8784:c98c4beb84d114c635f014cf47686d08a4bd12aca7200e1b9a2aa8\", \"phone\": \"6b75a36504f80b7990a4de991dfa58f9:5b7072d27e3979fb7ab0f37f392dc54e:bb119e07fc32d202a735\", \"address\": \"345b6563f672fbc74db179cef36dcdd7:4a57199000d68baf65ee417890c4183a:8f0bbd268f\", \"district\": \"hoc mon\"}','cancelled','2026-06-27 15:00:42','2026-06-27 23:35:25','bank_transfer','pending',NULL,NULL,NULL,NULL,NULL,'2026-06-27 23:35:25',NULL,0,0.00,0,1,'***','***','c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080','2026-06-27 15:00:41'),(6,'NK1782609449472_804E72',NULL,5589000.00,0.00,0.00,NULL,'none',NULL,NULL,0.00,0.00,NULL,0.00,558900.00,6147900.00,'VND','{\"city\": \"ho chi minh\", \"name\": \"toan\", \"ward\": \"700000\", \"email\": \"\", \"phone\": \"0726131e586742dea766edfc59ee0c36:c6679909a2ea4efbda176b91bfb3c3cc:29de05b6e9d28812114d\", \"address\": \"691e06488f4799bcabf07fea5a4d212d:c42d2be38c94b31fb959e29fce457462:bd278f4ef2\", \"district\": \"hoc mon\"}','cancelled','2026-06-28 01:17:29','2026-06-28 08:25:55','bank_transfer','pending',NULL,NULL,NULL,NULL,NULL,'2026-06-28 08:25:56',NULL,0,0.00,0,1,'***','***','','2026-06-28 01:17:29');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `page_sections`
--

DROP TABLE IF EXISTS `page_sections`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `page_sections` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `page_slug` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Trang đích: home, men, women, kids',
  `section_type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Loại: hero_slide, featured_collection, category_card, athlete_card, banner_cta',
  `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `subtitle` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `image_url` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mobile_image_url` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `link_url` varchar(1000) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `link_text` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `badge_text` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'VD: From 1.500.000 ₫, NEW',
  `icon` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Lucide icon name cho category card',
  `extra_data` json DEFAULT NULL COMMENT 'Dữ liệu mở rộng linh hoạt',
  `display_order` int DEFAULT '0',
  `is_active` tinyint DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ps_page_slug` (`page_slug`),
  KEY `idx_ps_page_type` (`page_slug`,`section_type`),
  KEY `idx_ps_order` (`display_order`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `page_sections`
--

LOCK TABLES `page_sections` WRITE;
/*!40000 ALTER TABLE `page_sections` DISABLE KEYS */;
INSERT INTO `page_sections` VALUES (1,'men','hero_slide','Men\'s Collection','Discover the latest in men\'s athletic and lifestyle gear','https://images.unsplash.com/photo-1483721310020-03333e577078?w=1200&q=80',NULL,'/men/clothing','Shop Clothing',NULL,NULL,NULL,1,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(2,'men','hero_slide','Running Essentials','Built for performance on every run','https://images.unsplash.com/photo-1552346154-21d32810aba3?w=1200&q=80',NULL,'/men/shoes','Shop Shoes',NULL,NULL,NULL,2,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(3,'men','hero_slide','Nike Air Max','Iconic comfort redefined','https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1200&q=80',NULL,'/categories?brand=nike','Explore',NULL,NULL,NULL,3,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(4,'men','featured_collection','Professional Essentials','Fly Off the Track','https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80',NULL,'/categories?gender=men&sport=running',NULL,'From 1.500.000 ₫',NULL,NULL,1,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(5,'men','featured_collection','Training','Fly On the Track','https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',NULL,'/categories?gender=men&sport=training',NULL,'From 1.200.000 ₫',NULL,NULL,2,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(6,'men','featured_collection','Basketball','Dominate the Court','https://images.unsplash.com/photo-1504450758481-7338eba7524a?w=800&q=80',NULL,'/categories?gender=men&sport=basketball',NULL,'From 2.500.000 ₫',NULL,NULL,3,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(7,'men','featured_collection','Lifestyle','Everyday Comfort','https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&q=80',NULL,'/categories?gender=men&category=lifestyle',NULL,'From 1.800.000 ₫',NULL,NULL,4,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(8,'men','category_card','Shoes',NULL,'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS9G9dQhScNSKbfNf4pg7KQdXTt-6sxms_pvnBBilxfCw&s=10',NULL,'/categories?gender=men&category=shoes',NULL,'200+','Footprints',NULL,1,1,'2026-04-10 10:20:15','2026-06-20 12:56:26'),(9,'men','category_card','Clothing',NULL,'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTXUASnn7F8H-I4KrhWAmRYK7h_unu_LoQQcMlTyRt1RtjmYQnBNIXDYTg&s=10',NULL,'/categories?gender=men&category=clothing',NULL,'150+','Shirt',NULL,2,1,'2026-04-10 10:20:15','2026-06-21 10:12:06'),(10,'men','category_card','Accessories',NULL,'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQh6M9G6sLyRdVQ77F4kUf9jSN38PNxlTbeE4xlcBuJSg&s=10',NULL,'/categories?gender=men&category=accessories',NULL,'80+','Backpack',NULL,3,1,'2026-04-10 10:20:15','2026-06-21 10:12:33'),(11,'men','category_card','Training',NULL,'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSdfVAv-cv3wBLf0GyOC7Fb8OHRu0vfO-kn4JSp6GfuQA&s=10',NULL,'/categories?sport=training',NULL,'90+','Dumbbell',NULL,4,1,'2026-04-10 10:20:15','2026-06-21 10:12:58'),(12,'men','category_card','Basketball',NULL,'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSSW5VSMopdt7IhNIwYPVfzLN7_Pg-zkHyFKwW5mYWFIg&s=10',NULL,'/categories?sport=basketball',NULL,'60+','Trophy',NULL,5,1,'2026-04-10 10:20:15','2026-06-21 10:13:31'),(13,'men','category_card','Running',NULL,'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTLVse9A-1Bj3toGKhpMOY9IKZbZUpukhJ313bW2ALAkQ&s=10',NULL,'/categories?sport=running',NULL,'75+','Timer',NULL,6,1,'2026-04-10 10:20:15','2026-06-21 10:13:55'),(14,'men','athlete_card','Ace Bailey','Comfort Zone','https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',NULL,'/categories?category=lifestyle',NULL,NULL,NULL,NULL,1,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(15,'men','athlete_card','Cade Cunningham','Effortless Game','https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&q=80',NULL,'/categories?sport=basketball',NULL,NULL,NULL,NULL,2,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(16,'men','athlete_card','Dylan Harper','Winning Formula','https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80',NULL,'/categories?sport=running',NULL,NULL,NULL,NULL,3,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(17,'women','hero_slide','Bộ Sưu Tập Nữ','Khám phá những thiết kế thể thao và thời trang mới nhất dành cho phụ nữ','https://images.unsplash.com/photo-1594381898411-846e7d193883?w=1200&q=80',NULL,'/categories?gender=women&category=clothing','Mua Ngay',NULL,NULL,NULL,1,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(18,'women','hero_slide','Essentials Nữ','Phong cách cho mọi buổi tập luyện','https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200&q=80',NULL,'/categories?category=essentials','Khám Phá',NULL,NULL,NULL,2,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(19,'women','hero_slide','Bộ Sưu Tập Yoga','Thoải mái trong từng động tác','https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=1200&q=80',NULL,'/categories?sport=yoga','Xem Thêm',NULL,NULL,NULL,3,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(20,'women','featured_collection','Essentials Nữ','Phong cách cho mọi buổi tập luyện','https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',NULL,'/categories?gender=women&category=lifestyle',NULL,NULL,NULL,NULL,1,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(21,'women','featured_collection','Bộ Sưu Tập Yoga','Thoải mái trong từng động tác','https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=800&q=80',NULL,'/categories?gender=women&sport=training',NULL,NULL,NULL,NULL,2,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(22,'women','athlete_card','Naomi Osaka','Phong Cách Đặc Trưng','https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80',NULL,'/categories?sport=tennis',NULL,NULL,NULL,NULL,1,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(23,'women','athlete_card','Serena Williams','Bộ Sưu Tập','https://images.unsplash.com/photo-1506152983158-b4a74a01c721?w=800&q=80',NULL,'/categories?sport=tennis',NULL,NULL,NULL,NULL,2,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(24,'women','athlete_card','Alex Morgan','Phong Cách Thi Đấu','https://images.unsplash.com/photo-1504450758481-7338eba7524a?w=800&q=80',NULL,'/categories?sport=football',NULL,NULL,NULL,NULL,3,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(25,'women','category_card','Giày',NULL,'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',NULL,'/categories?gender=women&category=shoes',NULL,NULL,NULL,NULL,1,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(26,'women','category_card','Quần Áo',NULL,'https://images.unsplash.com/photo-1594381898411-846e7d193883?w=800&q=80',NULL,'/categories?gender=women&category=clothing',NULL,NULL,NULL,NULL,2,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(27,'women','category_card','Phụ Kiện',NULL,'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',NULL,'/categories?gender=women&category=accessories',NULL,NULL,NULL,NULL,3,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(28,'kids','hero_slide','Kids Collection','Fun, comfortable, and ready for adventure','https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=1200&q=80',NULL,'/categories?gender=kids&category=clothing','Shop Clothing',NULL,NULL,NULL,1,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(29,'kids','hero_slide','Back to School','Gear up for learning','https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1200&q=80',NULL,'/categories?gender=kids&category=shoes','Shop Shoes',NULL,NULL,NULL,2,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(30,'kids','hero_slide','Active Kids','Ready for playground','https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1200&q=80',NULL,'/categories?gender=kids&sport=running','Explore',NULL,NULL,NULL,3,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(31,'kids','featured_collection','Back to School','Gear up for learning','https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=800&q=80',NULL,'/categories?gender=kids&category=lifestyle',NULL,'From 500.000 ₫',NULL,NULL,1,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(32,'kids','featured_collection','Sporty Kids','Ready for playground','https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80',NULL,'/categories?gender=kids&category=clothing',NULL,'From 350.000 ₫',NULL,NULL,2,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(33,'kids','featured_collection','Mini Jordan','Iconic style for little ones','https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&q=80',NULL,'/categories?brand=jordan&gender=kids',NULL,'From 1.200.000 ₫',NULL,NULL,3,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(34,'kids','featured_collection','Outdoor Play','Protection and comfort','https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=800&q=80',NULL,'/categories?gender=kids&sport=running',NULL,'From 600.000 ₫',NULL,NULL,4,1,'2026-04-10 10:20:15','2026-04-10 10:20:15'),(35,'kids','category_card','Giày',NULL,'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTdkWY9RYVzuiRnsdwZwAuDESYlYm9gGUE1i7snJjH9Gg&s=10',NULL,'/categories?gender=kids&category=shoes',NULL,'100+','Footprints',NULL,1,1,'2026-04-10 10:20:16','2026-06-21 10:15:02'),(36,'kids','category_card','Quần áo',NULL,'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSxpz1OBCbujYPVa0-_1B7tv_MieEgJ59c4WIQbZphgLA&s=10',NULL,'/categories?gender=kids&category=clothing',NULL,'80+','Shirt',NULL,2,1,'2026-04-10 10:20:16','2026-06-21 10:16:09'),(37,'kids','category_card','Phụ kiện',NULL,'https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/77f1ddd9-04c1-40a9-baf6-3bd6d014c594/Y+NK+CLASSIC+BKPK.png',NULL,'/categories?gender=kids&category=accessories',NULL,'40+','Backpack',NULL,3,1,'2026-04-10 10:20:16','2026-06-21 10:17:37'),(38,'kids','category_card','Trẻ nhỏ',NULL,'https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/5996f829-5621-43ea-a4d0-a335d7704a09/Y+NK+BOXY+BKPK.png',NULL,'/categories?gender=kids&age=baby',NULL,'30+','Baby',NULL,4,1,'2026-04-10 10:20:16','2026-06-21 10:17:59'),(39,'kids','category_card','Đi học',NULL,'https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/b621b2a0-de12-455e-abf3-b1d92f99af05/Y+NK+ELMNTL+BKPK+SHOEBOX.png',NULL,'/categories?gender=kids&category=lifestyle',NULL,'50+','School',NULL,5,1,'2026-04-10 10:20:16','2026-06-21 10:18:18'),(40,'kids','category_card','Thể thao',NULL,'https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/ca90e5f5-1499-4bb6-bf7a-0cc0d04f3945/ENT+LK+NK+DF+KIT+STAD+HM.png',NULL,'/categories?gender=kids&sport=running',NULL,'40+','Trophy',NULL,6,1,'2026-04-10 10:20:16','2026-06-21 10:19:02');
/*!40000 ALTER TABLE `page_sections` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pages`
--

DROP TABLE IF EXISTS `pages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `content` longtext,
  `is_active` tinyint DEFAULT '1',
  `meta_title` varchar(255) DEFAULT NULL,
  `meta_description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `id` (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pages`
--

LOCK TABLES `pages` WRITE;
/*!40000 ALTER TABLE `pages` DISABLE KEYS */;
INSERT INTO `pages` VALUES (1,'Về TOAN','about','TOAN là đại lý chính thức của Nike tại Việt Nam, mang đến cho khách hàng những sản phẩm chính hãng với chất lượng tốt nhất. Chúng tôi cam kết cung cấp trải nghiệm mua sắm tuyệt vời với dịch vụ khách hàng chuyên nghiệp.',1,'Về TOAN Nike Store','Tìm hiểu về TOAN - đại lý chính thức Nike tại Việt Nam','2025-12-06 14:11:35'),(2,'Chính sách bảo mật','privacy-policy','Chúng tôi cam kết bảo vệ thông tin cá nhân của khách hàng...',1,'Chính sách bảo mật','Chính sách bảo mật thông tin khách hàng','2025-12-06 14:11:35'),(3,'Điều khoản sử dụng','terms-of-use','Điều khoản và điều kiện sử dụng website',1,'Điều khoản sử dụng','Điều khoản và điều kiện sử dụng','2025-12-06 14:11:35'),(4,'Hướng dẫn mua hàng','guides','Hướng dẫn chi tiết cách đặt hàng và thanh toán',1,'Hướng dẫn mua hàng','Hướng dẫn mua hàng tại TOAN Nike Store','2025-12-06 14:11:35'),(5,'Chính Sách Trả Hàng','returns','\n          <section>\n            <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Thời Gian Trả Hàng</h2>\n            <p>Bạn có thể trả hàng trong vòng <strong>30 ngày</strong> kể từ ngày nhận hàng. Sản phẩm phải còn nguyên vẹn, chưa sử dụng và còn đầy đủ nhãn mác, hộp đựng.</p>\n          </section>\n          <section class=\"mt-6\">\n            <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Điều Kiện Trả Hàng</h2>\n            <ul class=\"list-disc pl-5 space-y-2\">\n              <li>Sản phẩm phải còn nguyên vẹn, chưa sử dụng</li>\n              <li>Còn đầy đủ nhãn mác, thẻ giá gốc</li>\n              <li>Còn hộp đựng và tài liệu kèm theo (nếu có)</li>\n              <li>Không bị hư hỏng, bẩn hoặc có mùi</li>\n              <li>Chưa giặt hoặc sử dụng</li>\n            </ul>\n          </section>\n          <section class=\"mt-6\">\n            <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Cách Thức Trả Hàng</h2>\n            <div class=\"space-y-4\">\n              <div>\n                <h3 class=\"font-bold\">Bước 1: Liên hệ với chúng tôi</h3>\n                <p>Đăng nhập vào tài khoản và truy cập trang <a href=\"/orders\" class=\"text-black underline\">Đơn Hàng</a> để yêu cầu trả hàng.</p>\n              </div>\n              <div>\n                <h3 class=\"font-bold\"> Bước 2: Đóng gói sản phẩm</h3>\n                <p>Đóng gói sản phẩm cẩn thận trong hộp đựng gốc (nếu có).</p>\n              </div>\n            </div>\n          </section>\n          <section class=\"mt-6\">\n            <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Hoàn Tiền</h2>\n            <p>Sau khi nhận và kiểm tra sản phẩm trả về, chúng tôi sẽ hoàn tiền cho bạn trong vòng <strong>5-7 ngày làm việc</strong>. Tiền sẽ được hoàn lại theo phương thức thanh toán ban đầu.</p>\n          </section>\n        ',1,'Chính Sách Trả Hàng - TOAN Store','Thông tin chi tiết về chính sách trả hàng và hoàn tiền tại TOAN Store.','2026-03-24 23:27:01'),(6,'Vận Chuyển Và Giao Hàng','shipping-delivery','\n          <section>\n            <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Phí Vận Chuyển</h2>\n            <ul class=\"list-disc pl-5 space-y-2\">\n              <li>Miễn phí vận chuyển cho đơn hàng trên <strong>1.000.000 ₫</strong></li>\n              <li>Phí vận chuyển <strong>30.000 ₫</strong> cho đơn hàng dưới 1.000.000 ₫</li>\n              <li>Áp dụng cho tất cả các đơn hàng trong nước</li>\n            </ul>\n          </section>\n          <section class=\"mt-6\">\n            <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Thời Gian Giao Hàng</h2>\n            <div class=\"space-y-4\">\n              <div>\n                <h3 class=\"font-bold\">Khu vực TP. Hồ Chí Minh và Hà Nội:</h3>\n                <p>1-2 ngày làm việc</p>\n              </div>\n              <div>\n                <h3 class=\"font-bold\">Các tỉnh thành khác:</h3>\n                <p>3-5 ngày làm việc</p>\n              </div>\n            </div>\n          </section>\n        ',1,'Vận Chuyển Và Giao Hàng - TOAN Store','Thông tin về phí vận chuyển và thời gian giao hàng tại TOAN Store.','2026-03-24 23:27:01'),(7,'Tùy Chọn Thanh Toán','payment-options','\n          <section>\n            <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Các Phương Thức Thanh Toán</h2>\n            <div class=\"space-y-4\">\n              <div class=\"border-l-4 border-black pl-4 py-1\">\n                <h3 class=\"font-bold\">Thanh Toán Khi Nhận Hàng (COD)</h3>\n                <p>Thanh toán bằng tiền mặt khi nhận hàng. Phương thức này phù hợp cho tất cả các đơn hàng.</p>\n              </div>\n              <div class=\"border-l-4 border-gray-300 pl-4 py-1\">\n                <h3 class=\"font-bold\">Chuyển Khoản Ngân Hàng</h3>\n                <p>Chuyển khoản trực tiếp vào tài khoản ngân hàng của chúng tôi. Thông tin tài khoản sẽ được gửi qua email sau khi đặt hàng.</p>\n              </div>\n              <div class=\"border-l-4 border-gray-300 pl-4 py-1\">\n                <h3 class=\"font-bold\">Ví Điện Tử (MoMo, ZaloPay)</h3>\n                <p>Thanh toán nhanh chóng và tiện lợi qua các ví điện tử phổ biến.</p>\n              </div>\n            </div>\n          </section>\n        ',1,'Tùy Chọn Thanh Toán - TOAN Store','Các phương thức thanh toán linh hoạt tại TOAN Store.','2026-03-24 23:27:01'),(8,'Hướng Dẫn Đặt Hàng','ordering','\n          <div class=\"space-y-8\">\n            <section class=\"border-l-4 border-black pl-6 py-2\">\n              <h2 class=\"text-2xl font-bold mb-2 text-gray-900\">1. Tìm Kiếm Sản Phẩm</h2>\n              <p class=\"text-gray-600\">Sử dụng thanh tìm kiếm hoặc duyệt qua các danh mục (Nam, Nữ, Trẻ Em) để tìm sản phẩm bạn yêu thích. Bạn có thể lọc theo size, màu sắc, giá cả và môn thể thao.</p>\n              <div class=\"mt-2 text-sm italic text-gray-500 bg-gray-50 p-3 rounded\">Mẹo: Kiểm tra bảng size ở trang chi tiết sản phẩm để chọn kích cỡ phù hợp nhất.</div>\n            </section>\n            <section class=\"border-l-4 border-gray-300 pl-6 py-2 mt-8\">\n              <h2 class=\"text-2xl font-bold mb-2 text-gray-900\">2. Thêm Vào Giỏ Hàng</h2>\n              <p class=\"text-gray-600\">Chọn size và số lượng, sau đó nhấn nút \"Thêm vào giỏ hàng\". Bạn có thể tiếp tục mua sắm hoặc đi đến giỏ hàng để kiểm tra lại các sản phẩm.</p>\n            </section>\n            <section class=\"border-l-4 border-gray-300 pl-6 py-2 mt-8\">\n              <h2 class=\"text-2xl font-bold mb-2 text-gray-900\">3. Thanh Toán</h2>\n              <p class=\"text-gray-600\">Nhập thông tin giao hàng và chọn phương thức thanh toán. Chúng tôi chấp nhận COD, Thẻ tín dụng, Chuyển khoản và Ví điện tử (Momo, ZaloPay).</p>\n            </section>\n            <section class=\"border-l-4 border-gray-300 pl-6 py-2 mt-8\">\n              <h2 class=\"text-2xl font-bold mb-2 text-gray-900\">4. Xác Nhận & Giao Hàng</h2>\n              <p class=\"text-gray-600\">Bạn sẽ nhận được email xác nhận đơn hàng ngay lập tức. Chúng tôi sẽ thông báo khi đơn hàng được gửi đi cùng mã vận đơn để bạn theo dõi.</p>\n            </section>\n          </div>\n        ',1,'Hướng Dẫn Đặt Hàng - TOAN Store','Cách thức đặt hàng đơn giản và nhanh chóng tại TOAN Store.','2026-03-24 23:31:18'),(9,'Hướng Dẫn Chọn Size','size-guide','\n          <h2 class=\"text-2xl font-bold mb-6 border-b pb-2\">Bảng quy đổi Size chuẩn</h2>\n          <div class=\"overflow-x-auto\">\n            <table class=\"w-full text-sm border-collapse\">\n              <thead>\n                <tr class=\"bg-gray-100\"><th class=\"border p-2\">US Men</th><th class=\"border p-2\">US Women</th><th class=\"border p-2\">EU</th><th class=\"border p-2\">CM</th></tr>\n              </thead>\n              <tbody>\n                <tr><td class=\"border p-2 text-center\">4</td><td class=\"border p-2 text-center\">5.5</td><td class=\"border p-2 text-center\">36</td><td class=\"border p-2 text-center\">23</td></tr>\n                <tr><td class=\"border p-2 text-center\">5</td><td class=\"border p-2 text-center\">6.5</td><td class=\"border p-2 text-center\">37.5</td><td class=\"border p-2 text-center\">23.5</td></tr>\n                <tr><td class=\"border p-2 text-center\">6</td><td class=\"border p-2 text-center\">7.5</td><td class=\"border p-2 text-center\">38.5</td><td class=\"border p-2 text-center\">24</td></tr>\n                <tr><td class=\"border p-2 text-center\">7</td><td class=\"border p-2 text-center\">8.5</td><td class=\"border p-2 text-center\">40</td><td class=\"border p-2 text-center\">25</td></tr>\n                <tr><td class=\"border p-2 text-center\">8</td><td class=\"border p-2 text-center\">9.5</td><td class=\"border p-2 text-center\">41</td><td class=\"border p-2 text-center\">26</td></tr>\n              </tbody>\n            </table>\n          </div>\n          <div class=\"mt-8\">\n            <h2 class=\"text-2xl font-bold mb-4 border-b pb-2\">Cách đo chân tại nhà</h2>\n            <ul class=\"list-decimal pl-5 space-y-2\">\n              <li>Đứng thẳng trên một bề mặt cứng với gót chân dựa vào tường.</li>\n              <li>Đo từ gót chân đến ngón chân dài nhất của bạn.</li>\n              <li>Sử dụng bảng quy đổi trên để tìm kích cỡ phù hợp.</li>\n            </ul>\n          </div>\n        ',1,'Hướng Dẫn Chọn Size - TOAN Store','Bảng quy đổi size giày nam và nữ chuẩn tại TOAN Store.','2026-03-24 23:31:18'),(10,'Hủy Đơn Hàng','order-cancellation','<section>\n    <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Điều Kiện Hủy Đơn</h2>\n    <p>Bạn có thể hủy đơn hàng <strong>trước khi đơn hàng được xác nhận</strong> hoặc trong vòng <strong>24 giờ</strong> kể từ khi đặt hàng.</p>\n    <ul class=\"list-disc pl-5 space-y-2 mt-3\">\n      <li>Đơn hàng ở trạng thái <strong>Chờ xử lý</strong> có thể hủy bất cứ lúc nào.</li>\n      <li>Đơn hàng đã được <strong>Xác nhận</strong> hoặc <strong>Đang giao</strong> không thể hủy trực tuyến.</li>\n      <li>Vui lòng liên hệ hotline để được hỗ trợ nếu cần hủy gấp.</li>\n    </ul>\n  </section>\n  <section class=\"mt-6\">\n    <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Cách Hủy Đơn Hàng</h2>\n    <div class=\"space-y-4\">\n      <div>\n        <h3 class=\"font-bold\">Bước 1: Đăng nhập tài khoản</h3>\n        <p>Truy cập trang <a href=\"/orders\" class=\"text-black underline\">Đơn Hàng</a> để xem danh sách đơn hàng của bạn.</p>\n      </div>\n      <div>\n        <h3 class=\"font-bold\">Bước 2: Chọn đơn hàng cần hủy</h3>\n        <p>Nhấn vào đơn hàng và chọn nút <strong>\"Hủy đơn\"</strong> nếu đơn hàng đang ở trạng thái cho phép.</p>\n      </div>\n      <div>\n        <h3 class=\"font-bold\">Bước 3: Xác nhận</h3>\n        <p>Chọn lý do hủy đơn và xác nhận. Bạn sẽ nhận được email thông báo hủy đơn thành công.</p>\n      </div>\n    </div>\n  </section>\n  <section class=\"mt-6\">\n    <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Hoàn Tiền Sau Khi Hủy</h2>\n    <p>Nếu bạn đã thanh toán trước, tiền sẽ được hoàn lại trong vòng <strong>3-5 ngày làm việc</strong> theo phương thức thanh toán ban đầu.</p>\n  </section>',1,'Hủy Đơn Hàng - TOAN Store','Hướng dẫn hủy đơn hàng và chính sách hoàn tiền tại TOAN Store.','2026-06-21 09:42:19'),(11,'Chính Sách Bảo Hành','warranty','<section>\n    <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Thời Gian Bảo Hành</h2>\n    <ul class=\"list-disc pl-5 space-y-2\">\n      <li><strong>Giày thể thao:</strong> Bảo hành <strong>6 tháng</strong> kể từ ngày mua.</li>\n      <li><strong>Quần áo thể thao:</strong> Bảo hành <strong>3 tháng</strong> kể từ ngày mua.</li>\n      <li><strong>Phụ kiện:</strong> Bảo hành <strong>1 tháng</strong> kể từ ngày mua.</li>\n    </ul>\n  </section>\n  <section class=\"mt-6\">\n    <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Điều Kiện Bảo Hành</h2>\n    <ul class=\"list-disc pl-5 space-y-2\">\n      <li>Sản phẩm bị lỗi do nhà sản xuất (đường may, vật liệu...).</li>\n      <li>Còn trong thời hạn bảo hành và có hóa đơn mua hàng.</li>\n      <li>Sản phẩm không bị hư hỏng do sử dụng sai cách hoặc tai nạn.</li>\n    </ul>\n  </section>\n  <section class=\"mt-6\">\n    <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Không Áp Dụng Bảo Hành</h2>\n    <ul class=\"list-disc pl-5 space-y-2\">\n      <li>Hao mòn tự nhiên theo thời gian sử dụng.</li>\n      <li>Hư hỏng do tai nạn, va đập, hoặc sử dụng sai mục đích.</li>\n      <li>Đã qua sửa chữa tại nơi khác.</li>\n      <li>Mất hóa đơn, tem nhãn bảo hành.</li>\n    </ul>\n  </section>\n  <section class=\"mt-6\">\n    <h2 class=\"text-2xl font-semibold mb-4 text-gray-900 border-b pb-2\">Quy Trình Bảo Hành</h2>\n    <div class=\"space-y-3\"> \n      <p><strong>Bước 1:</strong> Liên hệ <a href=\"/help/contact\" class=\"text-black underline\">Chúng Tôi</a> hoặc mang sản phẩm đến cửa hàng gần nhất.</p>\n      <p><strong>Bước 2:</strong> Cung cấp hóa đơn mua hàng và mô tả lỗi sản phẩm.</p>\n      <p><strong>Bước 3:</strong> Sản phẩm sẽ được kiểm tra và xử lý trong vòng <strong>7-10 ngày làm việc</strong>.</p>\n    </div>\n  </section>',1,'Chính Sách Bảo Hành - TOAN Store','Thông tin chi tiết về chính sách bảo hành sản phẩm tại TOAN Store.','2026-06-21 09:42:19');
/*!40000 ALTER TABLE `pages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_resets`
--

DROP TABLE IF EXISTS `password_resets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_resets` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `email_hash` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `token` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `used` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token` (`token`),
  KEY `idx_token` (`token`),
  KEY `idx_email` (`email`),
  KEY `idx_expires_at` (`expires_at`),
  KEY `idx_reset_email_hash` (`email_hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_resets`
--

LOCK TABLES `password_resets` WRITE;
/*!40000 ALTER TABLE `password_resets` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_resets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_methods`
--

DROP TABLE IF EXISTS `payment_methods`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_methods` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(100) NOT NULL,
  `name` varchar(255) NOT NULL,
  `config` json DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_methods`
--

LOCK TABLES `payment_methods` WRITE;
/*!40000 ALTER TABLE `payment_methods` DISABLE KEYS */;
INSERT INTO `payment_methods` VALUES (1,'cod','Thanh toán khi nhận hàng','{\"description\": \"Thanh toán bằng tiền mặt khi nhận hàng\"}',1),(2,'bank_transfer','Chuyển khoản ngân hàng','{\"banks\": [\"Vietcombank\", \"Techcombank\", \"VPBank\"]}',1),(3,'momo','Ví điện tử Momo','{\"api_endpoint\": \"https://payment.momo.vn\"}',1),(4,'vnpay','Cổng thanh toán VNPay','{\"api_endpoint\": \"https://sandbox.vnpayment.vn\"}',1),(5,'zalopay','ZaloPay','{\"api_endpoint\": \"https://zalopay.vn\"}',1);
/*!40000 ALTER TABLE `payment_methods` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permissions`
--

DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=119 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permissions`
--

LOCK TABLES `permissions` WRITE;
/*!40000 ALTER TABLE `permissions` DISABLE KEYS */;
INSERT INTO `permissions` VALUES (1,'view_products','Can view products','2025-12-06 14:11:35'),(2,'purchase_products','Can purchase products','2025-12-06 14:11:35'),(3,'manage_products','Can create, update, delete products','2025-12-06 14:11:35'),(4,'manage_orders','Can manage all orders','2025-12-06 14:11:35'),(5,'manage_users','Can manage users','2025-12-06 14:11:35'),(6,'view_reports','Can view sales and analytics reports','2025-12-06 14:11:35'),(7,'all','Master permission','2026-02-15 12:13:48'),(8,'read:users','View admin and customer users','2026-02-15 12:13:48'),(9,'write:users','Create/Edit users','2026-02-15 12:13:48'),(10,'delete:users','Delete users','2026-02-15 12:13:48'),(11,'manage:inventory','Full inventory management','2026-02-15 12:13:48'),(12,'manage:orders','Full order management','2026-02-15 12:13:48'),(13,'view:analytics','View business metrics','2026-02-15 12:13:48'),(21,'read:dashboard','Xem bảng điều khiển','2026-06-20 14:53:15'),(22,'read:products','Xem danh sách sản phẩm','2026-06-20 14:53:15'),(23,'write:products','Thêm/Sửa sản phẩm','2026-06-20 14:53:15'),(24,'delete:products','Xóa sản phẩm','2026-06-20 14:53:15'),(25,'read:categories','Xem danh mục sản phẩm','2026-06-20 14:53:15'),(26,'write:categories','Thêm/Sửa/Xóa danh mục','2026-06-20 14:53:15'),(27,'delete:categories','Xóa danh mục sản phẩm','2026-06-20 14:53:15'),(28,'read:orders','Xem đơn hàng','2026-06-20 14:53:15'),(29,'view:orders','Xem chi tiết đơn hàng','2026-06-20 14:53:15'),(30,'write:orders','Cập nhật trạng thái đơn hàng','2026-06-20 14:53:15'),(31,'delete:orders','Xóa đơn hàng','2026-06-20 14:53:15'),(32,'read:staff','Xem danh sách nhân viên','2026-06-20 14:53:15'),(33,'write:staff','Quản lý tài khoản nhân viên','2026-06-20 14:53:15'),(34,'delete:staff','Xóa hoặc vô hiệu hóa nhân viên','2026-06-20 14:53:15'),(35,'read:roles','Xem danh sách vai trò','2026-06-20 14:53:15'),(36,'write:roles','Cấu hình vai trò và quyền hạn','2026-06-20 14:53:15'),(37,'delete:roles','Xóa vai trò phân quyền','2026-06-20 14:53:15'),(38,'read:inventory','Xem kho hàng','2026-06-20 14:53:15'),(39,'write:inventory','Cập nhật số lượng tồn kho','2026-06-20 14:53:15'),(40,'delete:inventory','Xóa kho hoặc bản ghi tồn kho','2026-06-20 14:53:15'),(41,'read:warehouses','Xem danh sách kho hàng','2026-06-20 14:53:15'),(42,'write:warehouses','Tạo/Sửa kho hàng','2026-06-20 14:53:15'),(43,'delete:warehouses','Xóa kho hàng','2026-06-20 14:53:15'),(44,'read:media','Xem thư viện media','2026-06-20 14:53:15'),(45,'write:media','Upload/Xóa tệp media','2026-06-20 14:53:15'),(46,'delete:media','Xóa tệp media','2026-06-20 14:53:15'),(47,'read:refunds','Xem yêu cầu hoàn tiền','2026-06-20 14:53:15'),(48,'write:refunds','Phê duyệt/Từ chối hoàn tiền','2026-06-20 14:53:15'),(49,'read:contact','Xem yêu cầu liên hệ từ khách hàng','2026-06-20 14:53:15'),(50,'write:contact','Cập nhật trạng thái yêu cầu liên hệ','2026-06-20 14:53:15'),(51,'delete:contact','Xóa yêu cầu liên hệ','2026-06-20 14:53:15'),(52,'read:support','Xem phiên chat hỗ trợ khách hàng','2026-06-20 14:53:15'),(53,'write:support','Gán, trả lời và đóng phiên chat hỗ trợ','2026-06-20 14:53:15'),(54,'read:data_requests','Xem yêu cầu dữ liệu cá nhân','2026-06-20 14:53:15'),(55,'write:data_requests','Cập nhật xử lý yêu cầu dữ liệu cá nhân','2026-06-20 14:53:15'),(56,'read:reviews','Xem đánh giá sản phẩm','2026-06-20 14:53:15'),(57,'write:reviews','Duyệt, ẩn hoặc cập nhật đánh giá','2026-06-20 14:53:15'),(58,'delete:reviews','Xóa đánh giá sản phẩm','2026-06-20 14:53:15'),(59,'read:news','Xem bài viết tin tức','2026-06-20 14:53:15'),(60,'write:news','Thêm/Sửa/Xóa tin tức','2026-06-20 14:53:15'),(61,'delete:news','Xóa tin tức','2026-06-20 14:53:15'),(62,'read:marketing','Xem tổng quan marketing','2026-06-20 14:53:15'),(63,'write:marketing','Thiết lập tổng quan marketing','2026-06-20 14:53:15'),(64,'read:banners','Xem banner marketing','2026-06-20 14:53:15'),(65,'write:banners','Tạo/Sửa banner marketing','2026-06-20 14:53:15'),(66,'delete:banners','Xóa banner marketing','2026-06-20 14:53:15'),(67,'read:flash_sales','Xem danh sách flash sale','2026-06-20 14:53:15'),(68,'write:flash_sales','Tạo/Sửa flash sale','2026-06-20 14:53:15'),(69,'delete:flash_sales','Xóa flash sale','2026-06-20 14:53:15'),(70,'read:discounts','Xem chiến dịch giảm giá','2026-06-20 14:53:15'),(71,'write:discounts','Tạo/Sửa chiến dịch giảm giá','2026-06-20 14:53:15'),(72,'delete:discounts','Xóa chiến dịch giảm giá','2026-06-20 14:53:15'),(73,'read:vouchers','Xem voucher và coupon','2026-06-20 14:53:15'),(74,'write:vouchers','Tạo/Sửa voucher và coupon','2026-06-20 14:53:15'),(75,'delete:vouchers','Xóa voucher và coupon','2026-06-20 14:53:15'),(76,'read:gift_cards','Xem gift card','2026-06-20 14:53:15'),(77,'write:gift_cards','Tạo/Sửa/khóa/mở khóa gift card','2026-06-20 14:53:15'),(78,'delete:gift_cards','Xóa gift card','2026-06-20 14:53:15'),(79,'read:newsletter','Xem đăng ký bản tin','2026-06-20 14:53:15'),(80,'write:newsletter','Gửi bản tin marketing','2026-06-20 14:53:15'),(81,'delete:newsletter','Xóa đăng ký bản tin','2026-06-20 14:53:15'),(82,'read:cms','Xem tổng quan CMS','2026-06-20 14:53:15'),(83,'write:cms','Quản lý tổng quan CMS','2026-06-20 14:53:15'),(84,'read:pages','Xem danh sách trang CMS','2026-06-20 14:53:15'),(85,'write:pages','Tạo/Sửa trang CMS','2026-06-20 14:53:15'),(86,'delete:pages','Xóa trang CMS','2026-06-20 14:53:15'),(87,'read:menus','Xem danh sách menu điều hướng','2026-06-20 14:53:15'),(88,'write:menus','Tạo/Sửa menu điều hướng','2026-06-20 14:53:15'),(89,'delete:menus','Xóa menu điều hướng','2026-06-20 14:53:15'),(90,'read:page_content','Xem nội dung trang tĩnh','2026-06-20 14:53:15'),(91,'write:page_content','Cập nhật nội dung trang tĩnh','2026-06-20 14:53:15'),(92,'read:seo','Xem cấu hình SEO','2026-06-20 14:53:15'),(93,'write:seo','Cấu hình SEO hệ thống','2026-06-20 14:53:15'),(94,'read:faqs','Xem câu hỏi thường gặp','2026-06-20 14:53:15'),(95,'write:faqs','Tạo/Sửa câu hỏi thường gặp','2026-06-20 14:53:15'),(96,'delete:faqs','Xóa câu hỏi thường gặp','2026-06-20 14:53:15'),(97,'read:settings','Xem cài đặt chung','2026-06-20 14:53:15'),(98,'write:settings','Thay đổi cài đặt hệ thống','2026-06-20 14:53:15'),(99,'read:email_settings','Xem cấu hình email','2026-06-20 14:53:15'),(100,'write:email_settings','Cấu hình mẫu và máy chủ email','2026-06-20 14:53:15'),(101,'read:api_keys','Xem danh sách API keys','2026-06-20 14:53:15'),(102,'write:api_keys','Tạo/Sửa API keys','2026-06-20 14:53:15'),(103,'delete:api_keys','Xóa API keys','2026-06-20 14:53:15'),(104,'read:trash','Xem thùng rác','2026-06-20 14:53:15'),(105,'write:trash','Khôi phục mục từ thùng rác','2026-06-20 14:53:15'),(106,'delete:trash','Xóa vĩnh viễn mục trong thùng rác','2026-06-20 14:53:15'),(107,'read:wishlist','Xem phân tích danh sách mong muốn','2026-06-20 14:53:15'),(108,'read:security','Xem cấu hình bảo mật hệ thống','2026-06-20 14:53:15'),(109,'write:security','Cấu hình các thiết lập bảo mật và 2FA','2026-06-20 14:53:15'),(110,'read:automation','Xem cấu hình tự động hóa','2026-06-20 14:53:15'),(111,'write:automation','Quản lý tác vụ tự động hóa','2026-06-20 14:53:15'),(112,'read:audit_logs','Xem nhật ký hoạt động','2026-06-20 14:53:15'),(113,'view:audit_logs','Xem lịch sử thay đổi','2026-06-20 14:53:15'),(114,'read:reports','Xem báo cáo và phân tích hệ thống','2026-06-20 14:53:15'),(115,'write:reports','Kích hoạt hoặc cập nhật dữ liệu báo cáo','2026-06-20 14:53:15'),(116,'read:stores','Xem danh sách cửa hàng','2026-06-21 23:01:02'),(117,'write:stores','Thêm/Sửa thông tin cửa hàng','2026-06-21 23:01:02'),(118,'delete:stores','Xóa cửa hàng','2026-06-21 23:01:02');
/*!40000 ALTER TABLE `permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `point_transactions`
--

DROP TABLE IF EXISTS `point_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `point_transactions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `points` int NOT NULL,
  `type` enum('earn','redeem','expire','refund','adjust') NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `balance_after` int NOT NULL DEFAULT '0',
  `source` varchar(50) DEFAULT NULL,
  `source_id` varchar(100) DEFAULT NULL,
  `expires_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pt_user` (`user_id`),
  KEY `idx_pt_type` (`type`),
  KEY `idx_pt_expires` (`expires_at`),
  KEY `idx_pt_user_time` (`user_id`,`created_at` DESC),
  CONSTRAINT `point_transactions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `point_transactions`
--

LOCK TABLES `point_transactions` WRITE;
/*!40000 ALTER TABLE `point_transactions` DISABLE KEYS */;
INSERT INTO `point_transactions` VALUES (1,1,4211,'earn','Tích điểm từ đơn hàng #NK1781574192081_BE714C','2026-06-19 11:09:51',4211,'order','NK1781574192081_BE714C',NULL),(2,1,4211,'earn','Tích điểm từ đơn hàng #NK1781591888561_E1B80B','2026-06-21 15:44:06',8422,'order','NK1781591888561_E1B80B',NULL),(3,1,4211,'earn','Tích điểm từ đơn hàng #NK1781574192081_BE714C','2026-06-21 22:28:58',12633,'order','NK1781574192081_BE714C',NULL),(4,1,4211,'earn','Tích điểm từ đơn hàng #NK1781574192081_BE714C','2026-06-21 22:36:07',16844,'order','NK1781574192081_BE714C',NULL),(5,1,8755,'earn','Tích điểm từ đơn hàng #NK1782557317864_B0A493','2026-06-27 10:50:21',25599,'order','NK1782557317864_B0A493',NULL);
/*!40000 ALTER TABLE `point_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_attribute_values`
--

DROP TABLE IF EXISTS `product_attribute_values`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_attribute_values` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `attribute_id` bigint unsigned NOT NULL,
  `value_text` text,
  `value_id` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `option_id` (`value_id`),
  KEY `idx_product` (`product_id`),
  KEY `idx_attribute` (`attribute_id`),
  CONSTRAINT `product_attribute_values_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_attribute_values_ibfk_2` FOREIGN KEY (`attribute_id`) REFERENCES `attributes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_attribute_values_ibfk_3` FOREIGN KEY (`value_id`) REFERENCES `attribute_values` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_attribute_values`
--

LOCK TABLES `product_attribute_values` WRITE;
/*!40000 ALTER TABLE `product_attribute_values` DISABLE KEYS */;
/*!40000 ALTER TABLE `product_attribute_values` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_attributes`
--

DROP TABLE IF EXISTS `product_attributes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_attributes` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `attribute_id` bigint unsigned NOT NULL,
  `value` varchar(500) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  KEY `attribute_id` (`attribute_id`),
  CONSTRAINT `product_attributes_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_attributes_ibfk_2` FOREIGN KEY (`attribute_id`) REFERENCES `category_attributes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_attributes`
--

LOCK TABLES `product_attributes` WRITE;
/*!40000 ALTER TABLE `product_attributes` DISABLE KEYS */;
/*!40000 ALTER TABLE `product_attributes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_colors`
--

DROP TABLE IF EXISTS `product_colors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_colors` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `color_name` varchar(100) NOT NULL,
  `color_code` varchar(7) DEFAULT NULL COMMENT 'Hex code like #FF0000',
  `image_url` varchar(1000) DEFAULT NULL,
  `position` int DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_product_id` (`product_id`),
  CONSTRAINT `product_colors_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_colors`
--

LOCK TABLES `product_colors` WRITE;
/*!40000 ALTER TABLE `product_colors` DISABLE KEYS */;
INSERT INTO `product_colors` VALUES (1,1,'Black','#000000',NULL,0),(2,1,'White','#FFFFFF',NULL,0),(3,2,'White','#FFFFFF',NULL,0),(4,2,'Triple White','#FFFFFF',NULL,0),(5,4,'Bred','#000000',NULL,0),(6,6,'Panda','#000000',NULL,0),(7,3,'Grey','#808080',NULL,0),(8,5,'White','#FFFFFF',NULL,0),(9,7,'Volt/Black','#CEFF00',NULL,0);
/*!40000 ALTER TABLE `product_colors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_embeddings`
--

DROP TABLE IF EXISTS `product_embeddings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_embeddings` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `embedding` json NOT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `product_id` (`product_id`),
  CONSTRAINT `product_embeddings_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_embeddings`
--

LOCK TABLES `product_embeddings` WRITE;
/*!40000 ALTER TABLE `product_embeddings` DISABLE KEYS */;
/*!40000 ALTER TABLE `product_embeddings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_gender_categories`
--

DROP TABLE IF EXISTS `product_gender_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_gender_categories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `gender` enum('men','women','unisex','kids','boys','girls') NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_gender` (`gender`),
  KEY `idx_product_id` (`product_id`),
  CONSTRAINT `product_gender_categories_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_gender_categories`
--

LOCK TABLES `product_gender_categories` WRITE;
/*!40000 ALTER TABLE `product_gender_categories` DISABLE KEYS */;
/*!40000 ALTER TABLE `product_gender_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_images`
--

DROP TABLE IF EXISTS `product_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_images` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `color_id` bigint unsigned DEFAULT NULL,
  `url` varchar(1000) NOT NULL,
  `media_type` enum('image','video') NOT NULL DEFAULT 'image',
  `alt_text` varchar(255) DEFAULT NULL,
  `position` int DEFAULT '0',
  `is_main` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  KEY `fk_product_images_color` (`color_id`),
  KEY `idx_product_images_main` (`product_id`,`is_main`),
  CONSTRAINT `fk_product_images_color` FOREIGN KEY (`color_id`) REFERENCES `product_colors` (`id`) ON DELETE SET NULL,
  CONSTRAINT `product_images_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=48 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_images`
--

LOCK TABLES `product_images` WRITE;
/*!40000 ALTER TABLE `product_images` DISABLE KEYS */;
INSERT INTO `product_images` VALUES (1,1,NULL,'https://static.nike.com/a/images/t_web_pdp_535_v2/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/awjogtdnqxniqqk0wpgf/AIR+MAX+270.png','image','Nike Air Max 270',0,1),(3,2,NULL,'https://static.nike.com/a/images/t_PDP_1280_v1/f_auto,q_auto:eco/b7d9211c-26e7-431a-ac24-b0540fb3c00f/air-force-1-07-shoes-WrLlWX.png','image','Nike Air Force 1 - Main View',0,1),(4,2,NULL,'https://static.nike.com/a/images/t_web_pdp_535_v2/f_auto/a0a300da-2e16-4483-ba64-9815cf0598ac/AIR+FORCE+1+%2707.png','image','Nike Air Force 1 - Side View',1,0),(5,3,NULL,'https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/20ec15db-5080-40e3-9b1f-8af886de0f1c/AIR+ZOOM+PEGASUS+41.png','image','Nike Pegasus 40 - Main View',0,1),(6,4,NULL,'https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_126ab356-44d8-4a06-89b4-fcdcc8df0245,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/9dbb19ec-29e0-428f-b6e0-188d7ec8cc90/WMNS+AIR+JORDAN+1+MID.png','image','Air Jordan 1 Mid - Main View',0,1),(7,5,NULL,'https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/u_126ab356-44d8-4a06-89b4-fcdcc8df0245,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/964aa0e2-5f27-4ab4-93f6-9ee25b06bf26/AIR+JORDAN+4+RETRO+%28GS%29.png','image','Air Jordan 4 Retro - Main View',0,1),(8,6,NULL,'https://static.nike.com/a/images/t_web_pw_592_v2/f_auto/1834a673-dfc2-401a-8afa-9ea20abc26c5/W+NIKE+DUNK+LOW.png','image','Nike Dunk Low',0,1),(9,7,NULL,'https://static.nike.com/a/images/t_web_pdp_535_v2/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/4b3f60af-4f98-4b97-8e67-401e656d5601/ZM+VAPOR+16+ELITE+FG.png','image',NULL,0,1),(10,7,NULL,'https://static.nike.com/a/images/t_web_pdp_535_v2/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/b849691a-dc3c-4d2b-83a9-93fad27c7dba/ZM+VAPOR+16+ELITE+FG.png','image',NULL,1,0),(11,7,NULL,'https://static.nike.com/a/images/t_web_pdp_535_v2/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/17e73dac-b75c-44cf-9274-02b1731f7ee5/ZM+VAPOR+16+ELITE+FG.png','image',NULL,2,0),(12,7,NULL,'https://static.nike.com/a/images/t_web_pdp_535_v2/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/ef17a870-8a47-4a90-8a96-910e451b2b1a/ZM+VAPOR+16+ELITE+FG.png','image',NULL,3,0),(17,1,NULL,'https://static.nike.com/a/images/t_web_pdp_535_v2/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/zohr1uagxkvngypyrsg6/AIR+MAX+270.png','image','Nike Air Max 270',1,0),(18,1,NULL,'https://static.nike.com/a/images/t_web_pdp_535_v2/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/sdxif37re9xkdk2d7q0o/AIR+MAX+270.png','image','Nike Air Max 270',2,0),(19,1,NULL,'https://static.nike.com/a/images/t_web_pdp_535_v2/f_auto,u_9ddf04c7-2a9a-4d76-add1-d15af8f0263d,c_scale,fl_relative,w_1.0,h_1.0,fl_layer_apply/pog7ksulvzectpug6r9j/AIR+MAX+270.png','image','Nike Air Max 270',3,0),(47,22,NULL,'https://res.cloudinary.com/dbhfn2hqs/image/upload/v1781861016/toan-store/banners/ym4qw4iz88rigl4qkz05.jpg','image','Nike Terra Manta Suede',0,1);
/*!40000 ALTER TABLE `product_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_reviews`
--

DROP TABLE IF EXISTS `product_reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_reviews` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL,
  `product_id` bigint unsigned NOT NULL,
  `rating` int NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `comment` text,
  `author_name` varchar(255) DEFAULT NULL,
  `status` enum('pending','approved','rejected') DEFAULT 'pending',
  `is_verified_purchase` tinyint(1) DEFAULT '0',
  `helpful_count` int DEFAULT '0',
  `is_featured` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `order_id` bigint unsigned DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `admin_reply` text,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_review_user_product` (`product_id`,`user_id`),
  KEY `idx_product_id` (`product_id`),
  KEY `idx_status` (`status`),
  KEY `idx_rating` (`rating`),
  KEY `product_reviews_ibfk_1` (`user_id`),
  KEY `idx_product_approved_created` (`product_id`,`status`,`created_at` DESC),
  KEY `idx_product_rating` (`product_id`,`rating` DESC),
  KEY `idx_user_created` (`user_id`,`created_at` DESC),
  KEY `idx_reviews_deleted` (`deleted_at`),
  KEY `idx_reviews_product_deleted` (`product_id`,`deleted_at`),
  CONSTRAINT `product_reviews_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `product_reviews_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_reviews_chk_1` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_reviews`
--

LOCK TABLES `product_reviews` WRITE;
/*!40000 ALTER TABLE `product_reviews` DISABLE KEYS */;
/*!40000 ALTER TABLE `product_reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_variants`
--

DROP TABLE IF EXISTS `product_variants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_variants` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `sku` varchar(200) DEFAULT NULL,
  `size` varchar(20) DEFAULT NULL,
  `color_id` bigint unsigned DEFAULT NULL,
  `barcode` varchar(100) DEFAULT NULL,
  `attributes` json DEFAULT NULL COMMENT 'e.g., {"size": "42", "color": "Red", "width": "Standard"}',
  `price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `weight` decimal(10,3) DEFAULT '0.000',
  `height` decimal(10,3) DEFAULT '0.000',
  `width` decimal(10,3) DEFAULT '0.000',
  `depth` decimal(10,3) DEFAULT '0.000',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sku` (`sku`),
  KEY `idx_product_id` (`product_id`),
  KEY `idx_size` (`size`),
  KEY `idx_product_size` (`product_id`,`size`),
  KEY `idx_price` (`price`),
  KEY `product_variants_ibfk_2` (`color_id`),
  KEY `idx_product_color` (`product_id`,`color_id`),
  CONSTRAINT `product_variants_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_variants_ibfk_2` FOREIGN KEY (`color_id`) REFERENCES `product_colors` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_variant_price_non_negative` CHECK ((`price` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=79 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_variants`
--

LOCK TABLES `product_variants` WRITE;
/*!40000 ALTER TABLE `product_variants` DISABLE KEYS */;
INSERT INTO `product_variants` VALUES (1,1,'NK-AM270-BLK-38','38',1,NULL,'{\"size\": \"38\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 04:50:30'),(2,1,'NK-AM270-BLK-39','39',1,NULL,'{\"size\": \"39\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(3,1,'NK-AM270-BLK-40','40',1,NULL,'{\"size\": \"40\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(4,1,'NK-AM270-BLK-41','41',1,NULL,'{\"size\": \"41\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(5,1,'NK-AM270-BLK-42','42',1,NULL,'{\"size\": \"42\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(6,1,'NK-AM270-BLK-43','43',1,NULL,'{\"size\": \"43\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(7,1,'NK-AM270-BLK-44','44',1,NULL,'{\"size\": \"44\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(8,1,'NK-AM270-BLK-45','45',1,NULL,'{\"size\": \"45\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(9,2,'NK-AF1-WHT-38','38',3,NULL,'{\"size\": \"38\"}',2929000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(10,2,'NK-AF1-WHT-39','39',3,NULL,'{\"size\": \"39\"}',2929000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(11,2,'NK-AF1-WHT-40','40',3,NULL,'{\"size\": \"40\"}',2929000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(12,2,'NK-AF1-WHT-41','41',3,NULL,'{\"size\": \"41\"}',2929000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(13,2,'NK-AF1-WHT-42','42',3,NULL,'{\"size\": \"42\"}',2929000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(14,2,'NK-AF1-WHT-43','43',3,NULL,'{\"size\": \"43\"}',2929000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(15,2,'NK-AF1-WHT-44','44',3,NULL,'{\"size\": \"44\"}',2929000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(16,2,'NK-AF1-WHT-45','45',3,NULL,'{\"size\": \"45\"}',2929000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(17,3,'NK-PEG40-38','38',7,NULL,'{\"size\": \"38\"}',3519000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(18,3,'NK-PEG40-39','39',7,NULL,'{\"size\": \"39\"}',3519000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(19,3,'NK-PEG40-40','40',7,NULL,'{\"size\": \"40\"}',3519000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(20,3,'NK-PEG40-41','41',7,NULL,'{\"size\": \"41\"}',3519000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(21,3,'NK-PEG40-42','42',7,NULL,'{\"size\": \"42\"}',3519000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(22,3,'NK-PEG40-43','43',7,NULL,'{\"size\": \"43\"}',3519000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(23,3,'NK-PEG40-44','44',7,NULL,'{\"size\": \"44\"}',3519000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(24,3,'NK-PEG40-45','45',7,NULL,'{\"size\": \"45\"}',3519000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(25,4,'JD-J1MID-BRD-38','38',5,NULL,'{\"size\": \"38\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(26,4,'JD-J1MID-BRD-39','39',5,NULL,'{\"size\": \"39\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(27,4,'JD-J1MID-BRD-40','40',5,NULL,'{\"size\": \"40\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(28,4,'JD-J1MID-BRD-41','41',5,NULL,'{\"size\": \"41\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(29,4,'JD-J1MID-BRD-42','42',5,NULL,'{\"size\": \"42\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(30,4,'JD-J1MID-BRD-43','43',5,NULL,'{\"size\": \"43\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(31,4,'JD-J1MID-BRD-44','44',5,NULL,'{\"size\": \"44\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(32,4,'JD-J1MID-BRD-45','45',5,NULL,'{\"size\": \"45\"}',3829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(33,5,'JD-J4-WHT-38','38',8,NULL,'{\"size\": \"38\"}',5589000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(34,5,'JD-J4-WHT-39','39',8,NULL,'{\"size\": \"39\"}',5589000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(35,5,'JD-J4-WHT-40','40',8,NULL,'{\"size\": \"40\"}',5589000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(36,5,'JD-J4-WHT-41','41',8,NULL,'{\"size\": \"41\"}',5589000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(37,5,'JD-J4-WHT-42','42',8,NULL,'{\"size\": \"42\"}',5589000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(38,5,'JD-J4-WHT-43','43',8,NULL,'{\"size\": \"43\"}',5589000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(39,5,'JD-J4-WHT-44','44',8,NULL,'{\"size\": \"44\"}',5589000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(40,5,'JD-J4-WHT-45','45',8,NULL,'{\"size\": \"45\"}',5589000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(41,6,'NK-DUNK-PND-38','38',6,NULL,'{\"size\": \"38\"}',2829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(42,6,'NK-DUNK-PND-39','39',6,NULL,'{\"size\": \"39\"}',2829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(43,6,'NK-DUNK-PND-40','40',6,NULL,'{\"size\": \"40\"}',2829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(44,6,'NK-DUNK-PND-41','41',6,NULL,'{\"size\": \"41\"}',2829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(45,6,'NK-DUNK-PND-42','42',6,NULL,'{\"size\": \"42\"}',2829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(46,6,'NK-DUNK-PND-43','43',6,NULL,'{\"size\": \"43\"}',2829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(47,6,'NK-DUNK-PND-44','44',6,NULL,'{\"size\": \"44\"}',2829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(48,6,'NK-DUNK-PND-45','45',6,NULL,'{\"size\": \"45\"}',2829000.00,0.000,0.000,0.000,0.000,'2025-12-06 14:11:35','2026-03-09 01:34:05'),(64,7,'NK-MERC-VAP-38','38',9,NULL,'{\"sole\": \"FG\", \"material\": \"Flyknit\", \"speed_type\": \"Vapor\"}',5855000.00,0.000,0.000,0.000,0.000,'2026-02-04 13:58:24','2026-03-09 01:34:05'),(65,7,'NK-MERC-VAP-39','39',9,NULL,'{\"sole\": \"FG\", \"material\": \"Flyknit\", \"speed_type\": \"Vapor\"}',5855000.00,0.000,0.000,0.000,0.000,'2026-02-04 13:59:36','2026-03-09 01:34:05'),(66,7,'NK-MERC-VAP-40','40',9,NULL,'{\"sole\": \"FG\", \"material\": \"Flyknit\", \"speed_type\": \"Vapor\"}',5855000.00,0.000,0.000,0.000,0.000,'2026-02-04 14:00:15','2026-03-09 01:34:05'),(67,7,'NK-MERC-VAP-41','41',9,NULL,'{\"sole\": \"FG\", \"material\": \"Flyknit\", \"speed_type\": \"Vapor\"}',5855000.00,0.000,0.000,0.000,0.000,'2026-02-04 14:00:32','2026-03-09 01:34:05'),(68,7,'NK-MERC-VAP-42','42',9,NULL,'{\"sole\": \"FG\", \"material\": \"Flyknit\", \"speed_type\": \"Vapor\"}',5855000.00,0.000,0.000,0.000,0.000,'2026-02-04 14:00:45','2026-03-09 01:34:05'),(78,22,NULL,'43',NULL,NULL,NULL,0.00,0.000,0.000,0.000,0.000,'2026-06-21 03:35:29','2026-06-21 03:35:29');
/*!40000 ALTER TABLE `product_variants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `sku` varchar(100) DEFAULT NULL,
  `name` varchar(500) NOT NULL,
  `gender` enum('men','women','kids','unisex') DEFAULT 'unisex',
  `slug` varchar(512) NOT NULL,
  `short_description` text,
  `description` longtext,
  `brand_id` bigint unsigned DEFAULT NULL,
  `category_id` bigint unsigned DEFAULT NULL,
  `collection_id` bigint unsigned DEFAULT NULL,
  `price_cache` decimal(12,2) NOT NULL DEFAULT '0.00' COMMENT 'Denormalized: MIN(product_variants.price). Updated by app on variant change.',
  `msrp_price` decimal(12,2) DEFAULT NULL COMMENT 'Original retail price for display purposes only. Not used in checkout logic.',
  `cost_price` decimal(12,2) DEFAULT '0.00',
  `is_active` tinyint(1) DEFAULT '1',
  `is_featured` tinyint(1) DEFAULT '0',
  `is_new_arrival` tinyint(1) DEFAULT '0',
  `view_count` int DEFAULT '0',
  `sale_count` int DEFAULT '0',
  `meta_title` varchar(255) DEFAULT NULL,
  `meta_description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `sport_id` bigint unsigned DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  UNIQUE KEY `sku` (`sku`),
  KEY `brand_id` (`brand_id`),
  KEY `category_id` (`category_id`),
  KEY `collection_id` (`collection_id`),
  KEY `fk_product_sport` (`sport_id`),
  KEY `idx_deleted_at` (`deleted_at`),
  KEY `idx_category_active_created` (`category_id`,`is_active`,`created_at` DESC),
  KEY `idx_featured_active` (`is_featured`,`is_active`),
  KEY `idx_brand_active` (`brand_id`,`is_active`),
  KEY `idx_new_arrival_created` (`is_new_arrival`,`created_at` DESC),
  KEY `idx_products_category_active` (`category_id`,`is_active`,`deleted_at`),
  KEY `idx_products_sport_active` (`sport_id`,`is_active`,`deleted_at`),
  KEY `idx_products_created_at` (`created_at` DESC),
  KEY `idx_products_price` (`price_cache`),
  FULLTEXT KEY `idx_products_search` (`name`,`sku`,`description`),
  CONSTRAINT `fk_product_sport` FOREIGN KEY (`sport_id`) REFERENCES `sports` (`id`) ON DELETE SET NULL,
  CONSTRAINT `products_ibfk_1` FOREIGN KEY (`brand_id`) REFERENCES `brands` (`id`) ON DELETE SET NULL,
  CONSTRAINT `products_ibfk_2` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL,
  CONSTRAINT `products_ibfk_3` FOREIGN KEY (`collection_id`) REFERENCES `collections` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,'NK-AM270-BLK','Nike Air Max 270','unisex','nike-air-max-270-black','Comfortable all-day wear','The Nike Air Max 270 is inspired by two icons of big Air: the Air Max 180 and Air Max 93. It features Nike\'s biggest heel Air unit yet for a super-soft ride that feels as impossible as it looks.',1,4,1,3829000.00,4500000.00,0.00,1,0,1,0,0,NULL,NULL,'2025-12-06 14:11:35','2026-03-09 04:50:30',NULL,NULL),(2,'NK-AF1-WHT','Nike Air Force 1 \'07','unisex','nike-air-force-1-07-white','Classic basketball style','The radiance lives on in the Nike Air Force 1 \'07, the basketball original that puts a fresh spin on what you know best: durably stitched overlays, clean finishes and the perfect amount of flash to make you shine.',1,4,2,2929000.00,3500000.00,0.00,1,0,0,0,0,NULL,NULL,'2025-12-06 14:11:35','2025-12-06 14:11:35',NULL,NULL),(3,'NK-PEG40','Nike Pegasus 40','unisex','nike-pegasus-40','Running made responsive','A springy ride for every run, the Peg\'s familiar, just-for-you feel returns to help you accomplish your goals. This version has the same responsiveness and neutral support you love but with improved comfort in those sensitive areas of your foot, like the arch and toes.',1,1,4,3519000.00,4200000.00,0.00,1,0,0,0,0,NULL,NULL,'2025-12-06 14:11:35','2026-02-10 08:38:18',1,NULL),(4,'JD-J1MID-BRD','Air Jordan 1 Mid','unisex','air-jordan-1-mid-bred','Iconic basketball style','Inspired by the original AJ1, this mid-top edition maintains the iconic look you love while choice colours and crisp leather give it a distinct identity. With an encapsulated Air-Sole unit for cushioning and a Jumpman logo for heritage, this sneaker delivers on all counts.',2,2,NULL,3829000.00,4500000.00,0.00,1,0,1,0,0,NULL,NULL,'2025-12-06 14:11:35','2026-06-19 08:38:06',NULL,NULL),(5,'JD-J4-WHT','Air Jordan 4 Retro','unisex','air-jordan-4-retro-white-cement','Legendary performance','The Air Jordan 4 Retro brings back the iconic design with premium materials and Air cushioning. Featuring visible Air units and unique mesh panels, this shoe delivers the legendary look with modern comfort.',2,2,NULL,5589000.00,6500000.00,0.00,1,0,0,0,0,NULL,NULL,'2025-12-06 14:11:35','2025-12-06 14:11:35',NULL,NULL),(6,'NK-DUNK-PND','Nike Dunk Low','unisex','nike-dunk-low-panda','Streetwear classic','Created for the hardwood but taken to the streets, the Nike Dunk Low Retro returns with crisp overlays and original team colours. This basketball icon channels \'80s vibes with premium leather in the upper that looks good and breaks in even better.',1,4,3,2829000.00,3300000.00,0.00,1,0,0,0,0,NULL,NULL,'2025-12-06 14:11:35','2026-02-13 01:09:38',NULL,NULL),(7,'NK-MV16-ELT','Nike Mercurial Vapor 16 Elite','unisex','nike-mercurial-vapor-16-elite','','Obsessed with speed? So are the game\'s biggest stars. That\'s why we made this Elite boot with an improved 3/4-length Air Zoom unit. It gives you and the sport\'s fastest players the propulsive feel needed to break through the back line. The result is the most responsive Mercurial we\'ve ever made, because you demand greatness from yourself and your footwear.',1,6,NULL,5855000.00,7319000.00,0.00,1,0,1,0,0,NULL,NULL,'2026-02-04 11:02:44','2026-06-20 14:11:29',NULL,NULL),(22,'NT-001','Nike Terra Manta Suede','unisex','nike-terra-manta-suede','','',1,1,NULL,90000.00,99999.99,0.00,0,0,0,0,0,NULL,NULL,'2026-06-21 03:30:20','2026-06-22 01:26:48',NULL,NULL);
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_order_items`
--

DROP TABLE IF EXISTS `purchase_order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_order_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `purchase_order_id` int NOT NULL,
  `product_variant_id` int NOT NULL,
  `quantity` int NOT NULL,
  `unit_cost` decimal(12,2) NOT NULL,
  `received_quantity` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_order_items`
--

LOCK TABLES `purchase_order_items` WRITE;
/*!40000 ALTER TABLE `purchase_order_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `purchase_order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_orders`
--

DROP TABLE IF EXISTS `purchase_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `po_number` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `supplier_id` int NOT NULL,
  `status` enum('draft','sent','shipping','received','cancelled') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `total_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `expected_delivery` timestamp NULL DEFAULT NULL,
  `received_at` timestamp NULL DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `created_by_admin_id` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `po_number` (`po_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_orders`
--

LOCK TABLES `purchase_orders` WRITE;
/*!40000 ALTER TABLE `purchase_orders` DISABLE KEYS */;
/*!40000 ALTER TABLE `purchase_orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `refund_requests`
--

DROP TABLE IF EXISTS `refund_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `refund_requests` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `amount` decimal(10,2) NOT NULL,
  `reason` text NOT NULL,
  `images` json DEFAULT NULL,
  `status` enum('pending','approved','rejected','completed') DEFAULT 'pending',
  `admin_response` text,
  `admin_notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `refund_requests_fk_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `refund_requests_fk_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `refund_requests`
--

LOCK TABLES `refund_requests` WRITE;
/*!40000 ALTER TABLE `refund_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `refund_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `refunds`
--

DROP TABLE IF EXISTS `refunds`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `refunds` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `request_id` bigint unsigned DEFAULT NULL,
  `refund_amount` decimal(12,2) NOT NULL,
  `status` varchar(50) DEFAULT 'completed',
  `reason` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `refunds_ibfk_2` (`request_id`),
  CONSTRAINT `refunds_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `refunds_ibfk_2` FOREIGN KEY (`request_id`) REFERENCES `refund_requests` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `refunds`
--

LOCK TABLES `refunds` WRITE;
/*!40000 ALTER TABLE `refunds` DISABLE KEYS */;
/*!40000 ALTER TABLE `refunds` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `review_media`
--

DROP TABLE IF EXISTS `review_media`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `review_media` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `review_id` bigint unsigned NOT NULL,
  `media_type` enum('image','video') NOT NULL,
  `media_url` varchar(1000) NOT NULL,
  `thumbnail_url` varchar(1000) DEFAULT NULL COMMENT 'Thumbnail for videos or optimized image',
  `file_size` int DEFAULT NULL COMMENT 'File size in bytes',
  `mime_type` varchar(100) DEFAULT NULL COMMENT 'MIME type of the file',
  `position` int DEFAULT '0' COMMENT 'Display order',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_review_id` (`review_id`),
  KEY `idx_media_type` (`media_type`),
  CONSTRAINT `fk_review_media_review` FOREIGN KEY (`review_id`) REFERENCES `product_reviews` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='Stores media (images and videos) attached to product reviews';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `review_media`
--

LOCK TABLES `review_media` WRITE;
/*!40000 ALTER TABLE `review_media` DISABLE KEYS */;
INSERT INTO `review_media` VALUES (1,3,'image','/uploads/reviews/review_3_1772365771897_1bk65q.png',NULL,218648,'image/png',0,'2026-03-01 11:49:31'),(2,4,'image','/uploads/reviews/review_4_1772680921551_lrz3h.png',NULL,218648,'image/png',0,'2026-03-05 03:22:01');
/*!40000 ALTER TABLE `review_media` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_permissions`
--

DROP TABLE IF EXISTS `role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_permissions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `role_id` bigint unsigned NOT NULL,
  `permission_id` bigint unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `role_permissions_role_id_permission_id_unique` (`role_id`,`permission_id`),
  KEY `permission_id` (`permission_id`),
  CONSTRAINT `role_permissions_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `role_permissions_ibfk_2` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_permissions`
--

LOCK TABLES `role_permissions` WRITE;
/*!40000 ALTER TABLE `role_permissions` DISABLE KEYS */;
INSERT INTO `role_permissions` VALUES (1,1,1),(2,1,2),(3,2,1),(4,2,2),(12,3,1),(13,3,2),(14,3,3),(15,3,4),(16,3,5),(17,3,6),(18,3,7),(21,3,8),(22,3,9),(19,3,10),(20,3,11),(23,3,12),(24,3,13),(11,4,7);
/*!40000 ALTER TABLE `role_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'customer','Regular customer','2025-12-06 14:11:35','2025-12-06 14:11:35'),(2,'vip','VIP customer with special privileges','2025-12-06 14:11:35','2025-12-06 14:11:35'),(3,'admin','Administrator with full access','2025-12-06 14:11:35','2025-12-06 14:11:35'),(4,'super_admin','Full access to all systems','2026-02-15 12:13:48','2026-02-15 12:13:48'),(5,'manager','Manage inventory and orders','2026-02-15 12:13:48','2026-02-15 12:13:48'),(6,'staff','View and update status but no deletions','2026-02-15 12:13:48','2026-02-15 12:13:48'),(7,'support','Customer chat and basic viewing','2026-02-15 12:13:48','2026-02-15 12:13:48');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `search_analytics`
--

DROP TABLE IF EXISTS `search_analytics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `search_analytics` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `query` varchar(255) NOT NULL,
  `category_filter` varchar(100) DEFAULT NULL,
  `results_count` int DEFAULT '0',
  `processing_time_ms` int DEFAULT '0',
  `user_id` bigint unsigned DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_query` (`query`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_query_created` (`query`,`created_at` DESC),
  KEY `idx_category_created` (`category_filter`,`created_at` DESC),
  KEY `idx_user_created` (`user_id`,`created_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `search_analytics`
--

LOCK TABLES `search_analytics` WRITE;
/*!40000 ALTER TABLE `search_analytics` DISABLE KEYS */;
/*!40000 ALTER TABLE `search_analytics` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `security_logs`
--

DROP TABLE IF EXISTS `security_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `security_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL,
  `admin_id` bigint unsigned DEFAULT NULL,
  `event_type` varchar(100) NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `details` json DEFAULT NULL,
  `status` varchar(50) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_event` (`event_type`),
  KEY `idx_ip` (`ip_address`),
  KEY `idx_user` (`user_id`),
  KEY `idx_created` (`created_at`),
  KEY `idx_security_event_time` (`event_type`,`created_at` DESC)
) ENGINE=InnoDB AUTO_INCREMENT=1385 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `security_logs`
--

LOCK TABLES `security_logs` WRITE;
/*!40000 ALTER TABLE `security_logs` DISABLE KEYS */;
INSERT INTO `security_logs` VALUES (1,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 07:37:43'),(2,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 07:37:52'),(3,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 07:37:56'),(4,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 07:37:56'),(5,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 07:37:56'),(6,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 07:37:57'),(7,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 07:37:57'),(8,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 07:37:57'),(9,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 07:37:57'),(10,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 07:37:58'),(11,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(12,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(13,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(14,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(15,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(16,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(17,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(18,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(19,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(20,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(21,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:58'),(22,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(23,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(24,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(25,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(26,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(27,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(28,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(29,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(30,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(31,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(32,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(33,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(34,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(35,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(36,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(37,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(38,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(39,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(40,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(41,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(42,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(43,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(44,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(45,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(46,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(47,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(48,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(49,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:37:59'),(50,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(51,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(52,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(53,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(54,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(55,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(56,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(57,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(58,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(59,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(60,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(61,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(62,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(63,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(64,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(65,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(66,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:00'),(67,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:26'),(68,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:27'),(69,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:27'),(70,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:27'),(71,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:27'),(72,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:27'),(73,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:28'),(74,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:28'),(75,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:28'),(76,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:28'),(77,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:28'),(78,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 07:38:28'),(79,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 09:47:05'),(80,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-15 09:47:48'),(81,2,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"82a23f808925a6cc9bd1ef784bacf06220c530b7887d8a3c16c9cbc3d0631c37\"}',NULL,'2026-06-15 13:04:53'),(82,3,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"90548bad3fcca4a82383d20514136e98cdb794e570bb7e0245f03a23f482fc70\"}',NULL,'2026-06-15 13:06:50'),(83,4,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"19c45f87c085608a1ee337fd74c0a1b343e84e88b2387ac96143bb4af9e6004d\"}',NULL,'2026-06-15 13:07:26'),(84,5,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c2dd91a2bd78c37b64e6225c5ad2012efca472de8d2108afbdc299e54b3104f9\"}',NULL,'2026-06-15 13:08:08'),(85,6,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"7b11f744a4582a97368b995886808c9b0897a29de1b7f07178c03572ff0771a5\"}',NULL,'2026-06-15 13:10:14'),(86,7,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"ea90e65b87f48c0926d89433ff193608dad64824fcb2b51943176120ae3c5431\"}',NULL,'2026-06-15 13:11:35'),(87,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-15 13:14:52'),(88,8,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"25aae536ff6836a6980dd8869a949dec17f8887e4f97c7bf3d0b6c63aed63cdc\"}',NULL,'2026-06-15 13:14:55'),(89,1,NULL,'login_success','127.0.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-16 01:29:08'),(90,1,NULL,'login_success','127.0.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-16 04:03:02'),(91,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-16 06:36:29'),(92,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-16 07:01:00'),(93,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-19 08:37:47'),(94,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-19 09:18:38'),(95,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-19 09:35:34'),(96,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-19 11:03:01'),(97,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-19 11:56:06'),(98,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-19 12:04:17'),(99,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-19 12:17:45'),(100,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-19 12:30:19'),(101,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:56'),(102,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:57'),(103,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:57'),(104,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:57'),(105,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:57'),(106,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:58'),(107,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:58'),(108,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:58'),(109,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:58'),(110,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:58'),(111,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:59'),(112,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:56:59'),(113,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:00'),(114,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:00'),(115,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:00'),(116,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:00'),(117,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:01'),(118,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:18'),(119,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:19'),(120,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:19'),(121,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:19'),(122,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:20'),(123,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:20'),(124,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:20'),(125,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:21'),(126,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:21'),(127,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:34'),(128,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:36'),(129,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:36'),(130,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:37'),(131,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:37'),(132,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:38'),(133,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:38'),(134,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:38'),(135,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:39'),(136,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:39'),(137,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:39'),(138,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:40'),(139,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:58'),(140,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:59'),(141,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:57:59'),(142,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:00'),(143,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:00'),(144,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:00'),(145,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(146,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(147,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(148,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(149,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(150,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(151,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(152,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(153,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(154,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(155,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(156,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(157,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:01'),(158,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(159,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(160,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(161,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(162,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(163,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(164,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(165,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(166,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(167,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(168,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(169,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(170,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(171,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(172,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:02'),(173,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(174,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(175,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(176,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(177,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(178,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(179,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(180,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(181,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(182,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(183,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(184,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(185,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:03'),(186,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(187,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(188,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(189,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(190,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(191,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(192,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(193,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(194,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(195,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(196,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(197,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(198,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:04'),(199,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:05'),(200,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:05'),(201,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:05'),(202,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:05'),(203,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:05'),(204,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:05'),(205,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:05'),(206,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:05'),(207,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:05'),(208,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-19 15:58:05'),(209,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-20 02:06:20'),(210,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-20 02:27:34'),(211,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-20 02:52:49'),(212,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 03:24:44'),(213,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-20 08:34:40'),(214,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 09:10:10'),(215,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 09:41:35'),(216,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 1, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 09:41:59'),(217,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 09:41:59'),(218,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 1, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 09:43:59'),(219,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 09:43:59'),(220,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 1, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 09:44:33'),(221,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 09:44:33'),(222,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 1, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 10:03:57'),(223,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 10:04:15'),(224,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 10:19:53'),(225,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 1, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 10:22:35'),(226,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 2, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 10:22:38'),(227,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 3, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 10:22:39'),(228,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 4, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 10:22:40'),(229,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 5, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 10:22:41'),(230,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Account locked\", \"attempts\": 5, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 10:22:46'),(231,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Account locked\", \"attempts\": 5, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 10:23:31'),(232,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-20 12:48:47'),(233,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-20 13:13:46'),(234,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-20 15:02:16'),(235,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-20 15:25:29'),(236,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-20 15:48:29'),(237,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-20 23:51:46'),(238,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-21 00:50:05'),(239,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-21 00:52:24'),(240,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 1, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-21 00:52:41'),(241,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 2, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-21 00:52:55'),(242,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-21 00:53:06'),(243,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:15'),(244,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:15'),(245,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:15'),(246,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:15'),(247,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:15'),(248,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:25'),(249,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:35'),(250,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:38'),(251,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:43'),(252,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:52'),(253,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:01:56'),(254,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:02:05'),(255,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:02:06'),(256,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:02:07'),(257,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"analytics-heartbeat\", \"limit\": 30, \"windowMs\": 60000}',NULL,'2026-06-21 12:02:10'),(258,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"85fc92201185232171250de2c54011e7d2d685871b9b0af630e54759740c167e\"}',NULL,'2026-06-21 14:24:55'),(259,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"85fc92201185232171250de2c54011e7d2d685871b9b0af630e54759740c167e\"}',NULL,'2026-06-21 14:24:57'),(260,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"85fc92201185232171250de2c54011e7d2d685871b9b0af630e54759740c167e\"}',NULL,'2026-06-21 14:24:57'),(261,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"85fc92201185232171250de2c54011e7d2d685871b9b0af630e54759740c167e\"}',NULL,'2026-06-21 14:24:58'),(262,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"85fc92201185232171250de2c54011e7d2d685871b9b0af630e54759740c167e\"}',NULL,'2026-06-21 14:24:58'),(263,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"85fc92201185232171250de2c54011e7d2d685871b9b0af630e54759740c167e\"}',NULL,'2026-06-21 14:24:58'),(264,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"85fc92201185232171250de2c54011e7d2d685871b9b0af630e54759740c167e\"}',NULL,'2026-06-21 14:24:58'),(265,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"85fc92201185232171250de2c54011e7d2d685871b9b0af630e54759740c167e\"}',NULL,'2026-06-21 14:24:58'),(266,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"85fc92201185232171250de2c54011e7d2d685871b9b0af630e54759740c167e\"}',NULL,'2026-06-21 14:24:58'),(267,NULL,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"User not found\", \"emailHash\": \"85fc92201185232171250de2c54011e7d2d685871b9b0af630e54759740c167e\"}',NULL,'2026-06-21 14:24:59'),(268,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(269,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(270,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(271,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(272,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(273,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(274,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(275,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(276,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(277,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(278,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(279,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(280,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(281,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(282,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(283,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(284,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(285,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(286,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(287,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(288,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(289,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(290,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(291,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:24:59'),(292,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:00'),(293,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(294,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(295,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(296,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(297,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(298,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(299,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(300,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(301,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(302,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(303,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(304,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(305,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(306,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(307,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(308,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(309,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(310,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(311,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(312,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(313,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(314,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(315,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(316,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(317,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(318,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(319,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(320,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(321,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(322,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(323,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:01'),(324,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(325,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(326,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(327,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(328,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(329,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(330,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(331,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(332,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(333,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(334,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(335,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(336,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(337,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(338,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(339,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(340,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(341,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(342,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(343,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(344,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(345,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(346,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(347,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(348,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(349,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(350,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(351,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(352,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(353,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(354,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(355,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(356,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:02'),(357,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(358,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(359,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(360,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(361,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(362,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(363,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(364,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(365,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(366,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(367,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(368,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(369,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(370,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(371,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(372,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(373,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(374,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(375,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(376,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(377,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(378,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(379,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(380,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(381,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(382,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(383,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(384,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(385,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(386,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(387,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(388,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:03'),(389,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(390,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(391,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(392,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(393,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(394,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(395,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(396,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(397,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(398,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(399,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(400,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(401,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(402,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(403,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(404,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(405,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(406,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(407,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(408,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(409,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(410,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(411,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(412,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(413,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(414,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(415,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(416,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(417,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(418,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(419,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(420,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(421,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:04'),(422,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(423,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(424,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(425,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(426,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(427,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(428,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(429,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(430,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(431,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(432,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(433,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(434,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(435,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(436,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(437,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(438,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(439,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(440,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(441,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(442,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(443,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(444,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(445,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(446,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(447,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(448,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(449,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(450,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(451,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(452,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(453,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(454,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:05'),(455,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(456,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(457,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(458,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(459,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(460,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(461,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(462,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(463,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(464,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(465,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(466,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(467,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(468,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(469,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(470,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(471,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(472,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(473,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(474,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(475,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(476,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(477,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(478,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(479,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(480,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(481,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(482,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(483,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(484,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(485,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(486,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:06'),(487,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(488,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(489,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(490,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(491,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(492,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(493,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(494,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(495,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(496,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(497,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(498,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(499,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(500,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(501,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(502,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(503,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(504,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(505,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(506,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(507,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(508,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(509,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(510,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(511,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(512,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(513,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(514,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(515,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(516,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(517,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(518,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(519,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:07'),(520,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(521,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(522,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(523,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(524,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(525,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(526,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(527,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(528,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(529,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(530,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(531,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(532,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(533,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(534,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(535,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(536,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(537,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(538,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(539,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(540,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(541,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(542,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(543,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(544,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(545,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(546,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(547,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(548,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(549,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(550,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(551,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(552,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(553,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:08'),(554,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(555,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(556,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(557,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(558,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(559,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(560,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(561,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(562,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(563,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(564,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(565,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(566,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(567,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(568,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(569,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(570,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(571,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(572,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(573,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(574,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(575,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(576,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:09'),(577,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:29'),(578,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:30'),(579,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:30'),(580,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:32'),(581,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(582,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(583,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(584,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(585,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(586,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(587,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(588,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(589,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(590,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(591,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(592,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(593,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(594,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(595,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(596,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(597,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(598,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(599,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(600,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(601,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(602,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(603,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(604,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(605,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(606,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(607,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(608,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(609,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(610,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(611,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(612,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:33'),(613,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(614,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(615,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(616,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(617,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(618,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(619,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(620,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(621,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(622,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(623,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(624,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:34'),(625,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:51'),(626,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-21 14:25:52'),(627,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-21 14:30:47'),(628,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"order-lookup\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-21 14:45:33'),(629,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"order-lookup\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-21 14:45:33'),(630,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"order-lookup\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-21 14:45:33'),(631,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"order-lookup\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-21 14:45:33'),(632,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"order-lookup\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-21 14:45:34'),(633,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 01:23:35'),(634,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"order-lookup\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-22 01:40:20'),(635,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"order-lookup\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-22 01:40:21'),(636,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"order-lookup\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-22 01:41:08'),(637,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"order-lookup\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-22 01:43:20'),(638,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"order-lookup\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-22 01:43:21'),(639,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 05:50:32'),(640,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"refund_create\", \"limit\": 5, \"windowMs\": 3600000}',NULL,'2026-06-22 05:58:17'),(641,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(642,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(643,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(644,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(645,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(646,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(647,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(648,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(649,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(650,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(651,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(652,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(653,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(654,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(655,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(656,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(657,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(658,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:22'),(659,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(660,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(661,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(662,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(663,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(664,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(665,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(666,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(667,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(668,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(669,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(670,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(671,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(672,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(673,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(674,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(675,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(676,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(677,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(678,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(679,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(680,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(681,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(682,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(683,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(684,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(685,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(686,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(687,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(688,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(689,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(690,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:23'),(691,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(692,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(693,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(694,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(695,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(696,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(697,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(698,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(699,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(700,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(701,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(702,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(703,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(704,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:24'),(705,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:32'),(706,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:52'),(707,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:54'),(708,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:55'),(709,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:56'),(710,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:56'),(711,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:56'),(712,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:56'),(713,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:56'),(714,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:57'),(715,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:57'),(716,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:57'),(717,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:57'),(718,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:57'),(719,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:57'),(720,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:58'),(721,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:58'),(722,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:58'),(723,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:58'),(724,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:58'),(725,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:59'),(726,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:59'),(727,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:59'),(728,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:59'),(729,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:59'),(730,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:07:59'),(731,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:00'),(732,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:00'),(733,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:00'),(734,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:01'),(735,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(736,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(737,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(738,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(739,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(740,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(741,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(742,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(743,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(744,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(745,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(746,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(747,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(748,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(749,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(750,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(751,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(752,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(753,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(754,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(755,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(756,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(757,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:02'),(758,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(759,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(760,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(761,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(762,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(763,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(764,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(765,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(766,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(767,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(768,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(769,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(770,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(771,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(772,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(773,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(774,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(775,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(776,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(777,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(778,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(779,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(780,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(781,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(782,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(783,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(784,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(785,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(786,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(787,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(788,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(789,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(790,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:03'),(791,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(792,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(793,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(794,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(795,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(796,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(797,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(798,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(799,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(800,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(801,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(802,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(803,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(804,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(805,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(806,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(807,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(808,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(809,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(810,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(811,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(812,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(813,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(814,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(815,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(816,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(817,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(818,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(819,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(820,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(821,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(822,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(823,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(824,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:04'),(825,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(826,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(827,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(828,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(829,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(830,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(831,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(832,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(833,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(834,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(835,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(836,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(837,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(838,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(839,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(840,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(841,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(842,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(843,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(844,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(845,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(846,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(847,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(848,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(849,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(850,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(851,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(852,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(853,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(854,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(855,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(856,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(857,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:05'),(858,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(859,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(860,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(861,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(862,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(863,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(864,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(865,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(866,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(867,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(868,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(869,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(870,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(871,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(872,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(873,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(874,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(875,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(876,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(877,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(878,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(879,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(880,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(881,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(882,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(883,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(884,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(885,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(886,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(887,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(888,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(889,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(890,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(891,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:06'),(892,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(893,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(894,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(895,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(896,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(897,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(898,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(899,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(900,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(901,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(902,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(903,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(904,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(905,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(906,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(907,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(908,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(909,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(910,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(911,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(912,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(913,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(914,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(915,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(916,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(917,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(918,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(919,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(920,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(921,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(922,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(923,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(924,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:07'),(925,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(926,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(927,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(928,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(929,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(930,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(931,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(932,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(933,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(934,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(935,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(936,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(937,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(938,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(939,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(940,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(941,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(942,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(943,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(944,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(945,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(946,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(947,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(948,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(949,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(950,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(951,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(952,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(953,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(954,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(955,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(956,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(957,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:08'),(958,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(959,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(960,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(961,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(962,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(963,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(964,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(965,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(966,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(967,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(968,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(969,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(970,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(971,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(972,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(973,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(974,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(975,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(976,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(977,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(978,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(979,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(980,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(981,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(982,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(983,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(984,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(985,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(986,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(987,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(988,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(989,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(990,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(991,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:09'),(992,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(993,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(994,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(995,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(996,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(997,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(998,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(999,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1000,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1001,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1002,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1003,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1004,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1005,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1006,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1007,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1008,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1009,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1010,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1011,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1012,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1013,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1014,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1015,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1016,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1017,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1018,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1019,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1020,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1021,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1022,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1023,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1024,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:10'),(1025,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1026,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1027,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1028,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1029,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1030,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1031,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1032,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1033,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1034,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1035,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1036,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1037,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1038,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1039,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1040,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1041,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1042,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:11'),(1043,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:13'),(1044,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:14'),(1045,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:44'),(1046,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:45'),(1047,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:45'),(1048,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:45'),(1049,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:46'),(1050,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:46'),(1051,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:46'),(1052,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:46'),(1053,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"admin_login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:08:46'),(1054,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 1, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 06:09:02'),(1055,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 2, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 06:09:03'),(1056,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 3, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 06:09:03'),(1057,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 4, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 06:09:03'),(1058,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Invalid password\", \"attempts\": 5, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 06:09:04'),(1059,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Account locked\", \"attempts\": 5, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 06:09:04'),(1060,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Account locked\", \"attempts\": 5, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 06:09:05'),(1061,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Account locked\", \"attempts\": 5, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 06:09:06'),(1062,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Account locked\", \"attempts\": 5, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 06:09:06'),(1063,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Account locked\", \"attempts\": 5, \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-22 06:09:06'),(1064,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1065,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1066,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1067,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1068,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1069,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1070,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1071,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1072,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1073,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1074,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1075,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1076,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1077,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1078,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1079,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1080,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1081,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1082,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1083,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1084,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1085,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1086,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1087,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1088,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:06'),(1089,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1090,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1091,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1092,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1093,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1094,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1095,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1096,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1097,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1098,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1099,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1100,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1101,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1102,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1103,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1104,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1105,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1106,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1107,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1108,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1109,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1110,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1111,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1112,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1113,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1114,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1115,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1116,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1117,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1118,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1119,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1120,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1121,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:07'),(1122,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1123,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1124,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1125,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1126,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1127,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1128,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1129,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1130,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1131,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1132,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1133,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1134,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1135,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1136,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1137,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1138,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1139,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1140,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1141,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1142,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1143,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1144,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1145,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1146,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1147,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1148,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1149,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1150,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1151,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1152,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1153,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1154,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1155,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:08'),(1156,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1157,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1158,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1159,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1160,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1161,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1162,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1163,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1164,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1165,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1166,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1167,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1168,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1169,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1170,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1171,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1172,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1173,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1174,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1175,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1176,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1177,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1178,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1179,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1180,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1181,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1182,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1183,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1184,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1185,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1186,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1187,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:09'),(1188,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1189,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1190,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1191,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1192,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1193,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1194,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1195,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1196,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1197,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1198,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1199,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1200,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1201,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1202,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1203,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1204,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1205,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1206,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1207,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1208,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1209,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1210,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1211,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1212,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1213,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1214,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1215,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1216,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1217,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1218,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1219,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1220,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1221,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:10'),(1222,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1223,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1224,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1225,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1226,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1227,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1228,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1229,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1230,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1231,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1232,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1233,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1234,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1235,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1236,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1237,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1238,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1239,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1240,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1241,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1242,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1243,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1244,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1245,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1246,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1247,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1248,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1249,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1250,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1251,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1252,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1253,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1254,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:11'),(1255,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1256,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1257,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1258,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1259,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1260,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1261,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1262,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1263,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1264,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1265,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1266,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1267,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1268,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1269,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1270,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1271,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1272,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1273,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1274,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1275,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1276,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1277,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1278,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1279,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1280,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1281,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1282,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1283,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1284,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1285,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1286,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1287,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:12'),(1288,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1289,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1290,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1291,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1292,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1293,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1294,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1295,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1296,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1297,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1298,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1299,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1300,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1301,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1302,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1303,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1304,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1305,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1306,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1307,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1308,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1309,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1310,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1311,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1312,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1313,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1314,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1315,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1316,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1317,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1318,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1319,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1320,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1321,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:13'),(1322,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1323,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1324,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1325,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1326,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1327,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1328,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1329,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1330,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1331,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1332,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1333,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1334,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1335,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1336,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1337,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1338,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1339,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1340,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1341,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1342,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1343,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1344,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1345,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1346,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1347,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1348,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1349,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1350,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1351,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1352,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1353,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1354,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:14'),(1355,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1356,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1357,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1358,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1359,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1360,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1361,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1362,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1363,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1364,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1365,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1366,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1367,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1368,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1369,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1370,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1371,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1372,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1373,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:15'),(1374,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-login\", \"limit\": 10, \"windowMs\": 60000}',NULL,'2026-06-22 06:09:26'),(1375,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-27 10:43:56'),(1376,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-27 13:10:02'),(1377,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-27 13:16:59'),(1378,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-27 14:59:20'),(1379,1,NULL,'login_failed','172.18.0.1',NULL,'{\"reason\": \"Account banned\", \"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-27 15:38:06'),(1380,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-27 15:39:04'),(1381,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-27 17:30:31'),(1382,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-27 23:34:17'),(1383,NULL,NULL,'rate_limit_hit','172.18.0.1',NULL,'{\"tag\": \"auth-refresh\", \"limit\": 20, \"windowMs\": 900000}',NULL,'2026-06-29 13:56:32'),(1384,1,NULL,'login_success','172.18.0.1',NULL,'{\"emailHash\": \"c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080\"}',NULL,'2026-06-30 00:29:13');
/*!40000 ALTER TABLE `security_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `seo_metadata`
--

DROP TABLE IF EXISTS `seo_metadata`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `seo_metadata` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `entity_type` enum('product','category','collection','page') NOT NULL,
  `entity_id` bigint unsigned NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `description` text,
  `keywords` varchar(500) DEFAULT NULL,
  `og_image_url` varchar(1000) DEFAULT NULL,
  `canonical_url` varchar(500) DEFAULT NULL,
  `structured_data` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_entity` (`entity_type`,`entity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `seo_metadata`
--

LOCK TABLES `seo_metadata` WRITE;
/*!40000 ALTER TABLE `seo_metadata` DISABLE KEYS */;
/*!40000 ALTER TABLE `seo_metadata` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sepay_transactions`
--

DROP TABLE IF EXISTS `sepay_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sepay_transactions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `sepay_id` bigint DEFAULT NULL,
  `gateway` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `transaction_date` timestamp NULL DEFAULT NULL,
  `account_number` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `transfer_type` enum('in','out') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `transfer_amount` decimal(20,2) DEFAULT NULL,
  `accumulated` decimal(20,2) DEFAULT NULL,
  `content` text COLLATE utf8mb4_unicode_ci,
  `code` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reference_code` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sepay_id` (`sepay_id`),
  KEY `idx_sepay_id` (`sepay_id`),
  KEY `idx_sepay_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sepay_transactions`
--

LOCK TABLES `sepay_transactions` WRITE;
/*!40000 ALTER TABLE `sepay_transactions` DISABLE KEYS */;
/*!40000 ALTER TABLE `sepay_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shipment_items`
--

DROP TABLE IF EXISTS `shipment_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shipment_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `shipment_id` bigint unsigned NOT NULL,
  `order_item_id` bigint unsigned NOT NULL,
  `quantity` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `shipment_id` (`shipment_id`),
  KEY `order_item_id` (`order_item_id`),
  CONSTRAINT `shipment_items_ibfk_1` FOREIGN KEY (`shipment_id`) REFERENCES `shipments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `shipment_items_ibfk_2` FOREIGN KEY (`order_item_id`) REFERENCES `order_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shipment_items`
--

LOCK TABLES `shipment_items` WRITE;
/*!40000 ALTER TABLE `shipment_items` DISABLE KEYS */;
INSERT INTO `shipment_items` VALUES (3,3,1,1),(4,4,2,1);
/*!40000 ALTER TABLE `shipment_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shipments`
--

DROP TABLE IF EXISTS `shipments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shipments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `warehouse_id` bigint unsigned DEFAULT NULL,
  `tracking_number` varchar(100) DEFAULT NULL,
  `carrier` varchar(100) DEFAULT NULL,
  `status` varchar(50) DEFAULT 'preparing',
  `estimated_delivery` timestamp NULL DEFAULT NULL,
  `shipped_at` datetime DEFAULT NULL,
  `delivered_at` timestamp NULL DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `tracking_code` (`tracking_number`),
  KEY `idx_order_id` (`order_id`),
  KEY `idx_tracking_code` (`tracking_number`),
  KEY `idx_shipments_status` (`status`),
  CONSTRAINT `shipments_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shipments`
--

LOCK TABLES `shipments` WRITE;
/*!40000 ALTER TABLE `shipments` DISABLE KEYS */;
INSERT INTO `shipments` VALUES (3,1,NULL,'TRK1781861924034','GHTK','pending',NULL,NULL,NULL,'2026-06-19 09:38:44','2026-06-19 09:38:44'),(4,2,NULL,'TRK1781872244705','GHTK','pending',NULL,NULL,NULL,'2026-06-19 12:30:44','2026-06-19 12:30:44');
/*!40000 ALTER TABLE `shipments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shipping_carriers`
--

DROP TABLE IF EXISTS `shipping_carriers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shipping_carriers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `base_fee` decimal(12,2) NOT NULL DEFAULT '30000.00',
  `free_shipping_threshold` decimal(12,2) DEFAULT '1000000.00',
  `estimated_days` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT '2-4 ngày',
  `is_active` tinyint NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shipping_carriers`
--

LOCK TABLES `shipping_carriers` WRITE;
/*!40000 ALTER TABLE `shipping_carriers` DISABLE KEYS */;
INSERT INTO `shipping_carriers` VALUES (1,'Giao Hàng Nhanh (GHN)','GHN',30000.00,1000000.00,'2-3 ngày',1,'2026-06-28 15:04:05','2026-06-28 15:04:05'),(2,'Giao Hàng Tiết Kiệm (GHTK)','GHTK',25000.00,1000000.00,'2-4 ngày',1,'2026-06-28 15:04:05','2026-06-28 15:04:05'),(3,'Viettel Post','VTPOST',28000.00,1000000.00,'3-5 ngày',1,'2026-06-28 15:04:05','2026-06-28 15:04:05'),(4,'GrabExpress (Hỏa tốc)','GRAB',50000.00,2000000.00,'Trong ngày',1,'2026-06-28 15:04:05','2026-06-28 15:04:05');
/*!40000 ALTER TABLE `shipping_carriers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `site_settings`
--

DROP TABLE IF EXISTS `site_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `site_settings` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `key` varchar(100) NOT NULL,
  `value` json DEFAULT NULL,
  `description` varchar(255) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `value_type` varchar(50) DEFAULT 'string',
  PRIMARY KEY (`id`),
  UNIQUE KEY `id` (`id`),
  UNIQUE KEY `key` (`key`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `site_settings`
--

LOCK TABLES `site_settings` WRITE;
/*!40000 ALTER TABLE `site_settings` DISABLE KEYS */;
INSERT INTO `site_settings` VALUES (1,'social_links','\"{\\\"facebook\\\":\\\"https://www.facebook.com/dttgr\\\",\\\"instagram\\\":\\\"https://www.instagram.com/dt.toan69\\\",\\\"youtube\\\":\\\"https://www.youtube.com/@thanhhtoann\\\",\\\"twitter\\\":\\\"https://twitter.com/dttoan69\\\"}\"','Links to social media accounts','2026-06-29 22:29:24','json'),(2,'store_name','\"TOAN Store\"',NULL,'2026-03-21 15:21:13','string'),(3,'store_email','\"info@toanstore.com\"',NULL,'2026-06-19 08:39:34','string'),(4,'store_phone','\"0869426904\"',NULL,'2026-03-23 03:17:45','string'),(5,'store_address','\"TTN14 Xuân Thới Sơn\"',NULL,'2026-03-23 03:17:45','string'),(6,'store_city','\"Hồ Chí Minh\"',NULL,'2026-03-23 03:17:45','string'),(7,'store_country','\"Việt Nam\"',NULL,'2026-03-23 03:17:45','string'),(8,'store_currency','\"VND\"',NULL,'2026-03-21 15:21:13','string'),(9,'tax_rate','0.1',NULL,'2026-03-24 12:12:50','number'),(10,'shipping_cost_domestic','30000',NULL,'2026-03-24 12:12:50','number'),(11,'shipping_cost_international','100000',NULL,'2026-03-24 12:12:50','number'),(12,'facebook','\"https://www.facebook.com/dttgr\"',NULL,'2026-06-19 15:45:18','string'),(13,'instagram','\"https://www.instagram.com/dt.toan69\"',NULL,'2026-06-29 22:29:24','string'),(14,'youtube','\"https://www.youtube.com/@thanhhtoann\"',NULL,'2026-06-29 22:29:24','string'),(15,'twitter','\"https://twitter.com/dttoan69\"',NULL,'2026-06-29 22:29:24','string'),(17,'gift_wrap_fee','25000',NULL,'2026-03-24 12:12:50','number'),(18,'maintenance_mode','true',NULL,'2026-06-29 22:29:38','boolean'),(19,'admin_ip_whitelist','\"172.18.0.1,127.0.0.1,::1\"',NULL,'2026-06-15 13:14:11','string'),(20,'copyright_text','\"© 2026 TOAN Store, Inc. Bảo lưu mọi quyền.\"',NULL,'2026-03-23 03:42:50','string'),(21,'copyright_text_en','\"© 2026 TOAN Store, Inc. All Rights Reserved.\"',NULL,'2026-03-23 03:31:55','string'),(22,'shipping_fee','30000',NULL,'2026-06-27 17:42:25','string'),(23,'free_shipping_threshold','500000',NULL,'2026-06-27 17:42:25','string'),(24,'order_prefix','\"TS\"',NULL,'2026-03-23 13:29:02','string'),(25,'products_per_page','12',NULL,'2026-06-27 17:42:25','string'),(26,'facebook_pixel_id','\"\"',NULL,'2026-04-19 14:32:40','string'),(27,'google_analytics_id','\"\"',NULL,'2026-04-19 14:32:40','string');
/*!40000 ALTER TABLE `site_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `size_charts`
--

DROP TABLE IF EXISTS `size_charts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `size_charts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `brand` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'shoes',
  `gender` enum('men','women','unisex','kids') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unisex',
  `chart_data` json NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `size_charts`
--

LOCK TABLES `size_charts` WRITE;
/*!40000 ALTER TABLE `size_charts` DISABLE KEYS */;
/*!40000 ALTER TABLE `size_charts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sports`
--

DROP TABLE IF EXISTS `sports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sports` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(200) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `description` text,
  `image_url` varchar(1000) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=169 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sports`
--

LOCK TABLES `sports` WRITE;
/*!40000 ALTER TABLE `sports` DISABLE KEYS */;
INSERT INTO `sports` VALUES (1,'Running','running','Running shoes and gear',NULL,1,'2026-02-10 06:36:51','2026-02-10 06:36:51'),(2,'Basketball','basketball','Basketball shoes and apparel',NULL,1,'2026-02-10 06:36:51','2026-02-10 06:36:51'),(3,'Training & Gym','training','Training and gym gear',NULL,1,'2026-02-10 06:36:51','2026-02-10 06:36:51'),(4,'Football','football','Football boots and kits',NULL,1,'2026-02-10 06:36:51','2026-02-10 06:36:51'),(5,'Tennis','tennis','Tennis shoes and apparel',NULL,1,'2026-02-10 06:36:51','2026-02-10 06:36:51'),(6,'Yoga','yoga','Yoga and lifestyle apparel',NULL,1,'2026-02-10 06:36:51','2026-02-10 06:36:51'),(7,'Skateboarding','skateboarding','Skateboarding shoes and gear',NULL,1,'2026-02-10 06:36:51','2026-02-10 06:36:51');
/*!40000 ALTER TABLE `sports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_reservation_items`
--

DROP TABLE IF EXISTS `stock_reservation_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_reservation_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `reservation_id` bigint unsigned NOT NULL,
  `product_variant_id` bigint unsigned NOT NULL,
  `quantity` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_reservation_id` (`reservation_id`),
  KEY `idx_variant_id` (`product_variant_id`),
  CONSTRAINT `fk_res_items_parent` FOREIGN KEY (`reservation_id`) REFERENCES `stock_reservations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_res_items_variant` FOREIGN KEY (`product_variant_id`) REFERENCES `product_variants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_reservation_items`
--

LOCK TABLES `stock_reservation_items` WRITE;
/*!40000 ALTER TABLE `stock_reservation_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_reservation_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_reservations`
--

DROP TABLE IF EXISTS `stock_reservations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_reservations` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `session_id` varchar(255) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `user_id` bigint unsigned DEFAULT NULL,
  `order_id` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `session_id` (`session_id`),
  KEY `idx_expires_at` (`expires_at`),
  KEY `fk_reservations_user` (`user_id`),
  CONSTRAINT `fk_reservations_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_reservations`
--

LOCK TABLES `stock_reservations` WRITE;
/*!40000 ALTER TABLE `stock_reservations` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_reservations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `store_hours`
--

DROP TABLE IF EXISTS `store_hours`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `store_hours` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `store_id` bigint unsigned NOT NULL,
  `day_of_week` tinyint NOT NULL COMMENT '0=Sunday, 1=Monday, ..., 6=Saturday',
  `open_time` time DEFAULT NULL,
  `close_time` time DEFAULT NULL,
  `is_closed` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `store_id` (`store_id`),
  CONSTRAINT `store_hours_ibfk_1` FOREIGN KEY (`store_id`) REFERENCES `stores` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `store_hours`
--

LOCK TABLES `store_hours` WRITE;
/*!40000 ALTER TABLE `store_hours` DISABLE KEYS */;
INSERT INTO `store_hours` VALUES (1,1,0,'09:00:00','22:00:00',0),(2,1,1,'09:00:00','22:00:00',0),(3,1,2,'09:00:00','22:00:00',0),(4,1,3,'09:00:00','22:00:00',0),(5,1,4,'09:00:00','22:00:00',0),(6,1,5,'09:00:00','22:00:00',0),(7,1,6,'09:00:00','23:00:00',0),(8,2,0,'09:30:00','22:00:00',0),(9,2,1,'09:30:00','22:00:00',0),(10,2,2,'09:30:00','22:00:00',0),(11,2,3,'09:30:00','22:00:00',0),(12,2,4,'09:30:00','22:00:00',0),(13,2,5,'09:30:00','22:00:00',0),(14,2,6,'09:30:00','23:00:00',0),(15,3,0,'09:00:00','22:00:00',0),(16,3,1,'09:00:00','22:00:00',0),(17,3,2,'09:00:00','22:00:00',0),(18,3,3,'09:00:00','22:00:00',0),(19,3,4,'09:00:00','22:00:00',0),(20,3,5,'09:00:00','22:00:00',0),(21,3,6,'09:00:00','23:00:00',0);
/*!40000 ALTER TABLE `store_hours` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stores`
--

DROP TABLE IF EXISTS `stores`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stores` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `store_code` varchar(50) DEFAULT NULL,
  `address` text NOT NULL,
  `city` varchar(100) NOT NULL,
  `state` varchar(100) DEFAULT NULL,
  `country` varchar(100) DEFAULT 'Vietnam',
  `postal_code` varchar(20) DEFAULT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL,
  `description` text,
  `features` json DEFAULT NULL,
  `image_url` varchar(1000) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `opening_date` date DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`),
  UNIQUE KEY `store_code` (`store_code`),
  KEY `idx_city` (`city`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stores`
--

LOCK TABLES `stores` WRITE;
/*!40000 ALTER TABLE `stores` DISABLE KEYS */;
INSERT INTO `stores` VALUES (1,'TOAN Store Vincom Đồng Khởi','toan-vincom-dong-khoi','HCM-VCM01','72 Lê Thánh Tôn, Phường Bến Nghé, Quận 1','Hồ Chí Minh',NULL,'Vietnam',NULL,'0283822xxxx','dongkhoi@toanstore.vn',10.77688900,106.70245100,'Cửa hàng TOAN Store chính thức tại trung tâm TP.HCM',NULL,NULL,1,NULL,'2025-12-06 14:11:35','2025-12-08 03:03:39'),(2,'TOAN Store Vincom Mega Mall','toan-vincom-mega-mall','HN-VCM02','458 Minh Khai, Quận Hai Bà Trưng','Hà Nội',NULL,'Vietnam',NULL,'02466823xxxx','hanoi@toanstore.vn',20.99916700,105.85888900,'Cửa hàng TOAN Store lớn nhất Hà Nội',NULL,NULL,1,NULL,'2025-12-06 14:11:35','2025-12-08 03:03:39'),(3,'TOAN Store Vincom Center','toan-vincom-center-danang','DN-VCM01','910-912 Ngô Quyền, Quận Sơn Trà','Đà Nẵng',NULL,'Vietnam',NULL,'02363822xxxx','danang@toanstore.vn',16.06194400,108.22916700,'TOAN Store tại Đà Nẵng',NULL,NULL,1,NULL,'2025-12-06 14:11:35','2025-12-08 03:03:28');
/*!40000 ALTER TABLE `stores` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `suppliers`
--

DROP TABLE IF EXISTS `suppliers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `suppliers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contact_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` text COLLATE utf8mb4_unicode_ci,
  `status` enum('active','inactive') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `notes` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `suppliers`
--

LOCK TABLES `suppliers` WRITE;
/*!40000 ALTER TABLE `suppliers` DISABLE KEYS */;
/*!40000 ALTER TABLE `suppliers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_chats`
--

DROP TABLE IF EXISTS `support_chats`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `support_chats` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL,
  `guest_email` varchar(255) DEFAULT NULL,
  `guest_email_hash` varchar(64) DEFAULT NULL,
  `guest_name` varchar(255) DEFAULT NULL,
  `status` enum('active','waiting','resolved','closed') DEFAULT 'waiting',
  `access_token` varchar(255) DEFAULT NULL,
  `assigned_admin_id` bigint unsigned DEFAULT NULL,
  `first_response_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `last_message_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `assigned_admin_id` (`assigned_admin_id`),
  KEY `idx_status` (`status`),
  KEY `idx_user` (`user_id`),
  KEY `idx_updated` (`updated_at`),
  KEY `idx_last_message` (`last_message_at`),
  KEY `idx_access_token` (`access_token`),
  KEY `idx_status_last_message` (`status`,`last_message_at` DESC),
  KEY `idx_assigned_status` (`assigned_admin_id`,`status`),
  KEY `idx_user_status` (`user_id`,`status`),
  KEY `idx_guest_email_hash` (`guest_email_hash`),
  CONSTRAINT `support_chats_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `support_chats_ibfk_2` FOREIGN KEY (`assigned_admin_id`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `support_chats`
--

LOCK TABLES `support_chats` WRITE;
/*!40000 ALTER TABLE `support_chats` DISABLE KEYS */;
INSERT INTO `support_chats` VALUES (1,NULL,'***','ef1c5e07c795c10840bcaf3b0b58179643d6b2f060edd9b5565d2df432abd142','toan','waiting','3bdc62af-6934-4342-a88c-bd902add9c0f',NULL,NULL,'2026-06-19 15:48:19','2026-06-19 15:48:23','2026-06-19 15:48:24'),(2,1,'***',NULL,NULL,'resolved','49fce7a7-9f4c-473f-97b6-6581a9236aa7',1,NULL,'2026-06-20 09:11:18','2026-06-20 09:38:05','2026-06-20 09:38:06'),(3,NULL,'***','77fe05d79653c2d625195074c2570de42a627da59be44ba8ae6bfa68d2992c82','toan','active','0aa0dfdb-6034-4814-97c9-87e70fa6c8dc',1,NULL,'2026-06-20 09:36:58','2026-06-20 09:37:31','2026-06-20 09:37:32'),(4,1,'***',NULL,NULL,'resolved','7aa15d8c-707b-4944-bb47-0f704207e582',1,NULL,'2026-06-21 14:40:26','2026-06-28 15:34:21','2026-06-28 15:34:21');
/*!40000 ALTER TABLE `support_chats` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_messages`
--

DROP TABLE IF EXISTS `support_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `support_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `chat_id` bigint unsigned NOT NULL,
  `sender_type` enum('customer','admin') NOT NULL,
  `sender_id` bigint unsigned DEFAULT NULL,
  `message` text NOT NULL,
  `image_url` varchar(255) DEFAULT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `sender_id` (`sender_id`),
  KEY `idx_chat` (`chat_id`),
  KEY `idx_created` (`created_at`),
  KEY `idx_read` (`is_read`),
  CONSTRAINT `support_messages_ibfk_1` FOREIGN KEY (`chat_id`) REFERENCES `support_chats` (`id`) ON DELETE CASCADE,
  CONSTRAINT `support_messages_ibfk_2` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `support_messages`
--

LOCK TABLES `support_messages` WRITE;
/*!40000 ALTER TABLE `support_messages` DISABLE KEYS */;
INSERT INTO `support_messages` VALUES (1,1,'customer',NULL,'Xin chào, tôi cần hỗ trợ!',NULL,1,'2026-06-19 15:48:23'),(2,2,'customer',1,'Xin chào, tôi cần hỗ trợ!',NULL,1,'2026-06-20 09:11:21'),(3,3,'customer',NULL,'Xin chào, tôi cần hỗ trợ!',NULL,1,'2026-06-20 09:37:00'),(4,3,'admin',1,'hi',NULL,1,'2026-06-20 09:37:20'),(5,3,'customer',NULL,'ok',NULL,1,'2026-06-20 09:37:31'),(6,4,'customer',1,'hi',NULL,1,'2026-06-27 15:42:32'),(7,4,'customer',1,'ji',NULL,1,'2026-06-27 15:42:34');
/*!40000 ALTER TABLE `support_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `system_logs`
--

DROP TABLE IF EXISTS `system_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `level` varchar(20) NOT NULL DEFAULT 'ERROR',
  `module` varchar(100) DEFAULT NULL,
  `message` text NOT NULL,
  `details` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `system_logs`
--

LOCK TABLES `system_logs` WRITE;
/*!40000 ALTER TABLE `system_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `system_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transactions`
--

DROP TABLE IF EXISTS `transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `transactions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `payment_provider` enum('vnpay','momo','zalopay','bank_transfer','cod') NOT NULL,
  `transaction_code` varchar(100) DEFAULT NULL,
  `amount` decimal(15,2) NOT NULL,
  `status` enum('pending','success','failed','refunded') NOT NULL DEFAULT 'pending',
  `response_data` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_transaction_provider_code` (`payment_provider`,`transaction_code`),
  KEY `order_id` (`order_id`),
  KEY `user_id` (`user_id`),
  KEY `idx_transactions_order_status` (`order_id`,`status`),
  CONSTRAINT `transactions_fk_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `transactions_fk_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transactions`
--

LOCK TABLES `transactions` WRITE;
/*!40000 ALTER TABLE `transactions` DISABLE KEYS */;
/*!40000 ALTER TABLE `transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_addresses`
--

DROP TABLE IF EXISTS `user_addresses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_addresses` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `label` varchar(100) DEFAULT NULL,
  `recipient_name` varchar(255) DEFAULT NULL,
  `recipient_name_encrypted` text,
  `phone` varchar(255) DEFAULT NULL,
  `phone_encrypted` text,
  `address_line` varchar(255) DEFAULT NULL,
  `address_encrypted` text,
  `ward` varchar(100) DEFAULT NULL,
  `district` varchar(100) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `postal_code` varchar(20) DEFAULT NULL,
  `country` varchar(100) DEFAULT 'Vietnam',
  `is_default` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `is_encrypted` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `idx_is_encrypted` (`is_encrypted`),
  KEY `idx_user_addr_default` (`user_id`,`is_default`),
  CONSTRAINT `user_addresses_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_addresses`
--

LOCK TABLES `user_addresses` WRITE;
/*!40000 ALTER TABLE `user_addresses` DISABLE KEYS */;
INSERT INTO `user_addresses` VALUES (1,1,'nhà','toan',NULL,'***','7dc15ec83d1453325929c64c6c1207c3:6ba388fe1edcb80383d7694e5322d9f2:76c1d267959df2a2697e','***','efc4b39e67a1889017a4852097d3d698:83ea2861951b2565176dfa983afc60cd:322cc4a29c',NULL,NULL,'ho chi minh','hoc mon','700000','Vietnam',1,'2026-06-16 06:37:46',1);
/*!40000 ALTER TABLE `user_addresses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_consents`
--

DROP TABLE IF EXISTS `user_consents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_consents` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `purpose` enum('marketing','analytics','personalization','third_party') COLLATE utf8mb4_unicode_ci NOT NULL,
  `consent_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_granted` tinyint(1) DEFAULT '0',
  `granted_at` timestamp NULL DEFAULT NULL,
  `revoked_at` timestamp NULL DEFAULT NULL,
  `ip_address` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `version` int DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_consent_type` (`user_id`,`consent_type`),
  KEY `idx_user_purpose` (`user_id`,`purpose`),
  CONSTRAINT `user_consents_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_consents`
--

LOCK TABLES `user_consents` WRITE;
/*!40000 ALTER TABLE `user_consents` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_consents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_notification_preferences`
--

DROP TABLE IF EXISTS `user_notification_preferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_notification_preferences` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `type` enum('email','sms','push','promo','order','sms_order') NOT NULL,
  `enabled` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_type` (`user_id`,`type`),
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_notification_preferences`
--

LOCK TABLES `user_notification_preferences` WRITE;
/*!40000 ALTER TABLE `user_notification_preferences` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_notification_preferences` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `email_hash` varchar(64) DEFAULT NULL,
  `email_encrypted` text COMMENT 'AES-256-GCM encrypted email. Format: IV:AUTH_TAG:CIPHERTEXT',
  `password` varchar(255) DEFAULT NULL,
  `first_name` varchar(100) DEFAULT NULL,
  `last_name` varchar(100) DEFAULT NULL,
  `full_name` varchar(255) DEFAULT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `phone_encrypted` text,
  `date_of_birth` date DEFAULT NULL,
  `date_of_birth_encrypted` text,
  `is_encrypted` tinyint(1) DEFAULT '0',
  `gender` enum('male','female','other') DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `is_verified` tinyint(1) DEFAULT '0',
  `meta` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_banned` tinyint(1) DEFAULT '0' COMMENT 'User banned status: 0 = active, 1 = banned',
  `membership_tier` enum('bronze','silver','gold','platinum') DEFAULT 'bronze',
  `deleted_at` timestamp NULL DEFAULT NULL,
  `google_id` varchar(255) DEFAULT NULL,
  `facebook_id` varchar(255) DEFAULT NULL,
  `avatar_url` varchar(1000) DEFAULT NULL,
  `failed_login_attempts` int DEFAULT '0',
  `lockout_until` timestamp NULL DEFAULT NULL,
  `token_version` int DEFAULT '1',
  `two_factor_enabled` tinyint(1) DEFAULT '0',
  `email_notifications` tinyint(1) DEFAULT '1',
  `sms_notifications` tinyint(1) DEFAULT '0',
  `push_notifications` tinyint(1) DEFAULT '1',
  `promo_notifications` tinyint(1) DEFAULT '0',
  `order_notifications` tinyint(1) DEFAULT '1',
  `data_persistence` tinyint(1) DEFAULT '1',
  `public_profile` tinyint(1) DEFAULT '1',
  `sms_order_notifications` tinyint(1) DEFAULT '0',
  `lifetime_points` int NOT NULL DEFAULT '0',
  `available_points` int NOT NULL DEFAULT '0',
  `tier_updated_at` datetime DEFAULT NULL,
  `points_expiry_date` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `google_id` (`google_id`),
  UNIQUE KEY `facebook_id` (`facebook_id`),
  UNIQUE KEY `idx_email_hash` (`email_hash`),
  KEY `idx_is_banned` (`is_banned`),
  KEY `idx_deleted_at` (`deleted_at`),
  KEY `idx_is_encrypted` (`is_encrypted`),
  KEY `idx_email_verified` (`email`,`is_verified`),
  KEY `idx_active_created` (`is_active`,`created_at` DESC),
  KEY `idx_users_tier` (`membership_tier`),
  KEY `idx_users_lifetime` (`lifetime_points`),
  KEY `idx_tier_points` (`membership_tier`,`lifetime_points` DESC),
  KEY `idx_email_masked` (`email`),
  CONSTRAINT `chk_available_points_non_negative` CHECK ((`available_points` >= 0)),
  CONSTRAINT `chk_users_points_consistency` CHECK ((`available_points` <= `lifetime_points`))
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'***','c4a7f12dae8d8202b6e256ec3bb892cc1b007c48f6997ce7e489f32ebaa63080','be031c5a1f48654acb4ffe744738ec2a:058fc10bb9a2d233037b7dd80397570f:04fc8b46e6516732682585438b06aa6f93a57936cedbe9eb6274d5','$2b$12$ZeuLXfGa1OXq8T66w5L0MecfsehidM6rGd9T7AR5TD.jMLtwAPKiq','Toan','Dang',NULL,'***','3b56d406161fba404c6aebdeb91bf747:4a4d372d49ca74775216c30bded7538f:e02efb264fc013025c3f',NULL,'1c6ac79bff9356309e85d2c4126af3f8:2a20ddbd9495a8d251f84f8d0e976d75:cb3b172a615bf51deca6',1,'male',1,0,NULL,'2026-06-15 09:47:38','2026-06-28 11:28:13',0,'platinum',NULL,NULL,NULL,'https://res.cloudinary.com/dbhfn2hqs/image/upload/v1781516996/toan-store/products/evmkjzocx5ahgpljh2hi.jpg',0,NULL,11,0,1,1,1,1,1,1,1,1,25599,25599,'2026-06-21 22:28:58',NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vouchers`
--

DROP TABLE IF EXISTS `vouchers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vouchers` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(100) NOT NULL COMMENT 'One-time personal credit code. Claimed into user wallet, then applied at checkout.',
  `value` decimal(12,2) NOT NULL COMMENT 'Credit value of voucher',
  `applicable_tier` enum('bronze','silver','gold','platinum') DEFAULT 'bronze',
  `min_order_value` decimal(12,2) DEFAULT '0.00',
  `applicable_categories` json DEFAULT NULL,
  `discount_type` enum('fixed','percent') DEFAULT 'fixed' COMMENT 'fixed for credits, percent not used',
  `description` varchar(255) DEFAULT NULL,
  `issued_by_user_id` bigint unsigned DEFAULT NULL COMMENT 'Admin who created it',
  `recipient_user_id` bigint unsigned DEFAULT NULL COMMENT 'Specific user if personalized',
  `redeemed_by_user_id` bigint unsigned DEFAULT NULL COMMENT 'User who claimed it',
  `status` enum('active','inactive','redeemed','expired') DEFAULT 'active',
  `valid_from` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `valid_until` timestamp NULL DEFAULT NULL,
  `redeemed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `usage_limit` int DEFAULT '1' COMMENT '0 = unlimited',
  `usage_limit_per_user` int DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  KEY `recipient_user_id` (`recipient_user_id`),
  KEY `redeemed_by_user_id` (`redeemed_by_user_id`),
  KEY `status` (`status`),
  KEY `idx_deleted_at` (`deleted_at`),
  KEY `idx_status_valid` (`status`,`valid_until`),
  KEY `fk_vouchers_issuer` (`issued_by_user_id`),
  CONSTRAINT `fk_vouchers_issuer` FOREIGN KEY (`issued_by_user_id`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `vouchers_ibfk_1` FOREIGN KEY (`recipient_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `vouchers_ibfk_2` FOREIGN KEY (`redeemed_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vouchers`
--

LOCK TABLES `vouchers` WRITE;
/*!40000 ALTER TABLE `vouchers` DISABLE KEYS */;
INSERT INTO `vouchers` VALUES (1,'DANGTHANHTOAN',100000.00,'bronze',0.00,NULL,'fixed','dangthanhtoan',1,1,NULL,'active','2026-06-19 11:07:49','2026-10-10 00:00:00',NULL,'2026-06-19 11:07:49','2026-06-19 11:07:49',NULL,1,1);
/*!40000 ALTER TABLE `vouchers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `warehouses`
--

DROP TABLE IF EXISTS `warehouses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `warehouses` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `address` text,
  `location` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `priority` int DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `warehouses`
--

LOCK TABLES `warehouses` WRITE;
/*!40000 ALTER TABLE `warehouses` DISABLE KEYS */;
INSERT INTO `warehouses` VALUES (1,'Kho Hà Nội (Main)','Hà Nội','Hà Nội',1,'2026-02-13 07:03:50','2026-06-15 07:26:33',0),(2,'Kho TP.HCM','TP. Hồ Chí Minh','TP. Hồ Chí Minh',1,'2026-02-13 07:03:50','2026-06-15 07:26:33',0);
/*!40000 ALTER TABLE `warehouses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `wishlist_items`
--

DROP TABLE IF EXISTS `wishlist_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wishlist_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `wishlist_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `price_when_added` decimal(12,2) DEFAULT NULL,
  `added_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_wishlist_product` (`wishlist_id`,`product_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `wishlist_items_ibfk_1` FOREIGN KEY (`wishlist_id`) REFERENCES `wishlists` (`id`) ON DELETE CASCADE,
  CONSTRAINT `wishlist_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `wishlist_items`
--

LOCK TABLES `wishlist_items` WRITE;
/*!40000 ALTER TABLE `wishlist_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `wishlist_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `wishlists`
--

DROP TABLE IF EXISTS `wishlists`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wishlists` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `name` varchar(255) DEFAULT 'My Wishlist',
  `is_default` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `wishlists_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `wishlists`
--

LOCK TABLES `wishlists` WRITE;
/*!40000 ALTER TABLE `wishlists` DISABLE KEYS */;
INSERT INTO `wishlists` VALUES (1,1,'My Wishlist',1,'2026-06-15 09:50:35');
/*!40000 ALTER TABLE `wishlists` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-07-01 10:07:01
