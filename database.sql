/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19  Distrib 10.11.19-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: transit_db
-- ------------------------------------------------------
-- Server version	10.11.19-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `agencies`
--

DROP TABLE IF EXISTS `agencies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `agencies` (
  `agency_id` varchar(40) NOT NULL,
  `name` varchar(160) NOT NULL,
  `email` varchar(190) NOT NULL,
  `transport_type` enum('train','bus','taxi') NOT NULL DEFAULT 'bus',
  `status` enum('pending','approved','suspended','rejected') NOT NULL DEFAULT 'approved',
  `phone` varchar(30) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`agency_id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `agencies`
--

LOCK TABLES `agencies` WRITE;
/*!40000 ALTER TABLE `agencies` DISABLE KEYS */;
INSERT INTO `agencies` VALUES
('a1','القطار السريع','saree@agences.tariqi.dz','train','approved',NULL,'2026-12-23 17:38:14'),
('a10','رفقة للنقل الجماعي','rifqa@agences.tariqi.dz','taxi','approved',NULL,'2026-12-23 17:38:14'),
('a2','خطوط الشمال الكبرى','shamal@agences.tariqi.dz','train','approved',NULL,'2026-12-23 17:38:14'),
('a3','قطار الهضاب','hadab.train@agences.tariqi.dz','train','approved',NULL,'2026-12-23 17:38:14'),
('a4','حافلات الأطلس','atlas@agences.tariqi.dz','bus','approved',NULL,'2026-12-23 17:38:14'),
('a5','شركة النجمة للنقل','nejma@agences.tariqi.dz','bus','approved',NULL,'2026-12-23 17:38:14'),
('a6','رحلات الهضاب','hadab.bus@agences.tariqi.dz','bus','approved',NULL,'2026-12-23 17:38:14'),
('a7','نقل الساحل','sahil@agences.tariqi.dz','bus','approved',NULL,'2026-12-23 17:38:14'),
('a8','وفاق الأجرة الجماعية','wifaq@agences.tariqi.dz','taxi','approved',NULL,'2026-12-23 17:38:14'),
('a9','تاكسي الشمال','taxi.shamal@agences.tariqi.dz','taxi','approved',NULL,'2026-12-23 17:38:14');
/*!40000 ALTER TABLE `agencies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `agency_accounts`
--

DROP TABLE IF EXISTS `agency_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `agency_accounts` (
  `agency_id` varchar(40) NOT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `recovery_hash` char(64) DEFAULT NULL,
  `recovery_salt` char(32) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`agency_id`),
  CONSTRAINT `agency_accounts_ibfk_1` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`agency_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `agency_accounts`
--

LOCK TABLES `agency_accounts` WRITE;
/*!40000 ALTER TABLE `agency_accounts` DISABLE KEYS */;
INSERT INTO `agency_accounts` VALUES
('a1',NULL,NULL,NULL,'2026-12-23 17:38:15'),
('a10',NULL,NULL,NULL,'2026-12-23 17:38:15'),
('a2',NULL,NULL,NULL,'2026-12-23 17:38:15'),
('a3',NULL,NULL,NULL,'2026-12-23 17:38:15'),
('a4',NULL,NULL,NULL,'2026-12-23 17:38:15'),
('a5',NULL,NULL,NULL,'2026-12-23 17:38:15'),
('a6',NULL,NULL,NULL,'2026-12-23 17:38:15'),
('a7',NULL,NULL,NULL,'2026-12-23 17:38:15'),
('a8',NULL,NULL,NULL,'2026-12-23 17:38:15'),
('a9',NULL,NULL,NULL,'2026-12-23 17:38:15');
/*!40000 ALTER TABLE `agency_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `agency_bookings`
--

DROP TABLE IF EXISTS `agency_bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `agency_bookings` (
  `booking_ref` varchar(40) NOT NULL,
  `agency_id` varchar(40) NOT NULL,
  `customer_id` int(10) unsigned DEFAULT NULL,
  `booking_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`booking_json`)),
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`booking_ref`),
  KEY `customer_id` (`customer_id`),
  KEY `idx_agency_bookings` (`agency_id`,`created_at`),
  CONSTRAINT `agency_bookings_ibfk_1` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`agency_id`) ON DELETE CASCADE,
  CONSTRAINT `agency_bookings_ibfk_2` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `agency_bookings`
--

LOCK TABLES `agency_bookings` WRITE;
/*!40000 ALTER TABLE `agency_bookings` DISABLE KEYS */;
INSERT INTO `agency_bookings` VALUES
('TR-4MCFVJ','a7',NULL,'{\"ref\":\"TR-4MCFVJ\",\"status\":\"cancelled\",\"createdAt\":\"2026-12-23T18:21:34.379Z\",\"trip\":{\"id\":\"bus-360\",\"type\":\"bus\",\"operator\":\"نقل الساحل\",\"className\":\"عادية\",\"from\":\"laghouat\",\"to\":\"alger\",\"date\":\"2026-12-31\",\"depart\":360,\"arrive\":740,\"nextDay\":false,\"arriveDate\":\"2026-12-31\",\"duration\":380,\"km\":411,\"price\":1070,\"total\":40,\"occupied\":[1,3,4,5,6,8,9,10,11,12,13,15,18,19,20,23,24,25,26,28,29,30,32,35,36,37,38,39],\"freeSeats\":12},\"seats\":[16],\"passengers\":[{\"name\":\"MUSTAPHACHARAFEDDINNE BAHALLAH\",\"seat\":16}],\"contact\":{\"phone\":\"+213556653960\",\"email\":\"m.bahallah.infg@lagh-univ.dz\"},\"payment\":\"cash\",\"paymentStatus\":\"unpaid\",\"cardLast4\":\"\",\"fee\":50,\"total\":1120,\"cancelledAt\":\"2026-12-24T09:42:15.817Z\",\"cancelledBy\":\"admin\",\"cancelReason\":\"إلغاء الرحلة: الرحلة الغة بلا سبب\"}','2026-12-23 18:21:34','2026-12-24 09:42:15');
/*!40000 ALTER TABLE `agency_bookings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `agency_trip_blocks`
--

DROP TABLE IF EXISTS `agency_trip_blocks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `agency_trip_blocks` (
  `block_id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `agency_id` varchar(40) NOT NULL,
  `trip_date` date NOT NULL,
  `from_city` varchar(40) NOT NULL,
  `to_city` varchar(40) NOT NULL,
  `trip_key` varchar(100) NOT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`block_id`),
  UNIQUE KEY `uq_block` (`agency_id`,`trip_date`,`from_city`,`to_city`,`trip_key`),
  CONSTRAINT `agency_trip_blocks_ibfk_1` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`agency_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `agency_trip_blocks`
--

LOCK TABLES `agency_trip_blocks` WRITE;
/*!40000 ALTER TABLE `agency_trip_blocks` DISABLE KEYS */;
/*!40000 ALTER TABLE `agency_trip_blocks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `agency_trip_rules`
--

DROP TABLE IF EXISTS `agency_trip_rules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `agency_trip_rules` (
  `rule_id` varchar(80) NOT NULL,
  `agency_id` varchar(40) NOT NULL,
  `from_city` varchar(40) NOT NULL,
  `to_city` varchar(40) NOT NULL,
  `departure_min` smallint(5) unsigned NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `seats` smallint(5) unsigned NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `days_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`days_json`)),
  `details_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`details_json`)),
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`rule_id`),
  KEY `agency_id` (`agency_id`),
  KEY `idx_rules_search` (`from_city`,`to_city`,`active`),
  CONSTRAINT `agency_trip_rules_ibfk_1` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`agency_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `agency_trip_rules`
--

LOCK TABLES `agency_trip_rules` WRITE;
/*!40000 ALTER TABLE `agency_trip_rules` DISABLE KEYS */;
/*!40000 ALTER TABLE `agency_trip_rules` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `card_transactions`
--

DROP TABLE IF EXISTS `card_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `card_transactions` (
  `transaction_id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `card_id` int(10) unsigned NOT NULL,
  `tx_type` enum('topup','fare','refund','adjustment') NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `balance_after` decimal(10,2) NOT NULL,
  `reference` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`transaction_id`),
  KEY `idx_ct_card_date` (`card_id`,`created_at`),
  CONSTRAINT `fk_ct_card` FOREIGN KEY (`card_id`) REFERENCES `smart_cards` (`card_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `card_transactions`
--

LOCK TABLES `card_transactions` WRITE;
/*!40000 ALTER TABLE `card_transactions` DISABLE KEYS */;
/*!40000 ALTER TABLE `card_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customer_addresses`
--

DROP TABLE IF EXISTS `customer_addresses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `customer_addresses` (
  `address_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `customer_id` int(10) unsigned NOT NULL,
  `label` varchar(40) DEFAULT NULL,
  `street` varchar(200) NOT NULL,
  `city` varchar(100) NOT NULL,
  `postal_code` varchar(20) DEFAULT NULL,
  `country` varchar(80) NOT NULL,
  `is_default` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`address_id`),
  KEY `fk_ca_cust` (`customer_id`),
  CONSTRAINT `fk_ca_cust` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customer_addresses`
--

LOCK TABLES `customer_addresses` WRITE;
/*!40000 ALTER TABLE `customer_addresses` DISABLE KEYS */;
INSERT INTO `customer_addresses` VALUES
(2,8,'المنزل','غير محدد','الأغواط',NULL,'الجزائر',1);
/*!40000 ALTER TABLE `customer_addresses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customer_categories`
--

DROP TABLE IF EXISTS `customer_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `customer_categories` (
  `category_id` tinyint(3) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(60) NOT NULL,
  `discount_percent` decimal(5,2) NOT NULL DEFAULT 0.00,
  `requires_proof` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `name` (`name`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`discount_percent` between 0 and 100)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customer_categories`
--

LOCK TABLES `customer_categories` WRITE;
/*!40000 ALTER TABLE `customer_categories` DISABLE KEYS */;
INSERT INTO `customer_categories` VALUES
(1,'Adult',0.00,0);
/*!40000 ALTER TABLE `customer_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `customer_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `category_id` tinyint(3) unsigned NOT NULL DEFAULT 1,
  `email` varchar(190) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `first_name` varchar(80) NOT NULL,
  `last_name` varchar(80) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `birth_date` date DEFAULT NULL,
  `preferred_language` char(2) NOT NULL DEFAULT 'en',
  `accepts_marketing` tinyint(1) NOT NULL DEFAULT 0,
  `status` enum('pending','active','suspended','closed') NOT NULL DEFAULT 'pending',
  `email_verified_at` datetime DEFAULT NULL,
  `category_verified_at` datetime DEFAULT NULL,
  `last_login_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`customer_id`),
  UNIQUE KEY `email` (`email`),
  KEY `fk_cust_cat` (`category_id`),
  KEY `idx_cust_name` (`last_name`,`first_name`),
  CONSTRAINT `fk_cust_cat` FOREIGN KEY (`category_id`) REFERENCES `customer_categories` (`category_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES
(8,1,'m.bahallah.infg@lagh-univ.dz','$2y$12$6uz7YcQNmS.e5ho8FTvdS.dWCBQrrYnWAzsXbbPqSvQapNd6ldwXC','MUSTAPHACHARAFEDDINNE','BAHALLAH','+213556653960',NULL,'ar',0,'active',NULL,NULL,'2026-12-24 10:42:23','2026-12-23 18:24:49','2026-12-24 09:42:23');
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `employees`
--

DROP TABLE IF EXISTS `employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `employees` (
  `employee_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `role_id` tinyint(3) unsigned NOT NULL,
  `employee_number` varchar(20) NOT NULL,
  `first_name` varchar(80) NOT NULL,
  `last_name` varchar(80) NOT NULL,
  `email` varchar(190) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `license_number` varchar(50) DEFAULT NULL,
  `license_expiry` date DEFAULT NULL,
  `hire_date` date NOT NULL,
  `status` enum('active','on_leave','suspended','terminated') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`employee_id`),
  UNIQUE KEY `employee_number` (`employee_number`),
  UNIQUE KEY `email` (`email`),
  KEY `fk_emp_role` (`role_id`),
  CONSTRAINT `fk_emp_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employees`
--

LOCK TABLES `employees` WRITE;
/*!40000 ALTER TABLE `employees` DISABLE KEYS */;
/*!40000 ALTER TABLE `employees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `fare_products`
--

DROP TABLE IF EXISTS `fare_products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `fare_products` (
  `product_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(30) NOT NULL,
  `name` varchar(100) NOT NULL,
  `product_type` enum('single','return','multi_ride','day_pass','week_pass','month_pass','year_pass') NOT NULL,
  `mode_id` tinyint(3) unsigned DEFAULT NULL,
  `validity_minutes` int(10) unsigned DEFAULT NULL,
  `validity_days` smallint(5) unsigned DEFAULT NULL,
  `max_rides` smallint(5) unsigned DEFAULT NULL,
  `base_price` decimal(10,2) NOT NULL,
  `is_zone_based` tinyint(1) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`product_id`),
  UNIQUE KEY `code` (`code`),
  KEY `fk_fp_mode` (`mode_id`),
  CONSTRAINT `fk_fp_mode` FOREIGN KEY (`mode_id`) REFERENCES `transport_modes` (`mode_id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`base_price` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `fare_products`
--

LOCK TABLES `fare_products` WRITE;
/*!40000 ALTER TABLE `fare_products` DISABLE KEYS */;
/*!40000 ALTER TABLE `fare_products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `favorites`
--

DROP TABLE IF EXISTS `favorites`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `favorites` (
  `favorite_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `customer_id` int(10) unsigned NOT NULL,
  `route_id` int(10) unsigned DEFAULT NULL,
  `stop_id` int(10) unsigned DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`favorite_id`),
  KEY `fk_fav_cust` (`customer_id`),
  KEY `fk_fav_route` (`route_id`),
  KEY `fk_fav_stop` (`stop_id`),
  CONSTRAINT `fk_fav_cust` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fav_route` FOREIGN KEY (`route_id`) REFERENCES `routes` (`route_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fav_stop` FOREIGN KEY (`stop_id`) REFERENCES `stops` (`stop_id`) ON DELETE CASCADE,
  CONSTRAINT `CONSTRAINT_1` CHECK (`route_id` is not null <> (`stop_id` is not null))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `favorites`
--

LOCK TABLES `favorites` WRITE;
/*!40000 ALTER TABLE `favorites` DISABLE KEYS */;
/*!40000 ALTER TABLE `favorites` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `maintenance_records`
--

DROP TABLE IF EXISTS `maintenance_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `maintenance_records` (
  `maintenance_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `vehicle_id` int(10) unsigned NOT NULL,
  `performed_by` int(10) unsigned DEFAULT NULL,
  `maintenance_type` enum('preventive','corrective','inspection','cleaning') NOT NULL,
  `description` text DEFAULT NULL,
  `cost` decimal(12,2) NOT NULL DEFAULT 0.00,
  `started_at` datetime NOT NULL,
  `finished_at` datetime DEFAULT NULL,
  `next_due_date` date DEFAULT NULL,
  PRIMARY KEY (`maintenance_id`),
  KEY `fk_mr_vehicle` (`vehicle_id`),
  KEY `fk_mr_emp` (`performed_by`),
  CONSTRAINT `fk_mr_emp` FOREIGN KEY (`performed_by`) REFERENCES `employees` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mr_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`vehicle_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `maintenance_records`
--

LOCK TABLES `maintenance_records` WRITE;
/*!40000 ALTER TABLE `maintenance_records` DISABLE KEYS */;
/*!40000 ALTER TABLE `maintenance_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `management_records`
--

DROP TABLE IF EXISTS `management_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `management_records` (
  `record_key` varchar(50) NOT NULL,
  `payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`payload`)),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`record_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `management_records`
--

LOCK TABLES `management_records` WRITE;
/*!40000 ALTER TABLE `management_records` DISABLE KEYS */;
INSERT INTO `management_records` VALUES
('cities','[\"الجزائر العاصمة\",\"وهران\",\"قسنطينة\",\"عنابة\",\"سطيف\",\"بجاية\",\"تلمسان\",\"سيدي بلعباس\",\"البليدة\",\"تيزي وزو\",\"بسكرة\",\"سكيكدة\",\"باتنة\",\"الشلف\",\"مستغانم\",\"جيجل\",\"البويرة\",\"المدية\",\"تبسة\",\"الجلفة\",\"الأغواط\",\"غرداية\",\"ورقلة\"]','2026-12-24 09:36:34'),
('log','[{\"at\":\"2026-12-24T09:42:15.817Z\",\"admin\":\"المدير\",\"text\":\"إلغاء رحلة الأغواط ← الجزائر العاصمة بتاريخ 2026-12-31 - السبب: الرحلة الغة بلا سبب\"}]','2026-12-24 09:42:15');
/*!40000 ALTER TABLE `management_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notification_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `customer_id` int(10) unsigned NOT NULL,
  `type` enum('alert','ticket','payment','promo','account','support') NOT NULL,
  `title` varchar(150) NOT NULL,
  `message` text NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`notification_id`),
  KEY `idx_notif_unread` (`customer_id`,`is_read`),
  CONSTRAINT `fk_notif_cust` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_methods`
--

DROP TABLE IF EXISTS `payment_methods`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_methods` (
  `method_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `customer_id` int(10) unsigned NOT NULL,
  `method_type` enum('card','bank_transfer','mobile_wallet','cash') NOT NULL,
  `provider` varchar(60) DEFAULT NULL,
  `provider_token` varchar(255) DEFAULT NULL,
  `last4` char(4) DEFAULT NULL,
  `expiry_month` tinyint(3) unsigned DEFAULT NULL,
  `expiry_year` smallint(5) unsigned DEFAULT NULL,
  `is_default` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`method_id`),
  KEY `fk_pm_cust` (`customer_id`),
  CONSTRAINT `fk_pm_cust` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_methods`
--

LOCK TABLES `payment_methods` WRITE;
/*!40000 ALTER TABLE `payment_methods` DISABLE KEYS */;
/*!40000 ALTER TABLE `payment_methods` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `promotions`
--

DROP TABLE IF EXISTS `promotions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `promotions` (
  `promo_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(30) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `discount_type` enum('percent','fixed') NOT NULL,
  `discount_value` decimal(10,2) NOT NULL,
  `valid_from` datetime NOT NULL,
  `valid_until` datetime NOT NULL,
  `max_uses` int(10) unsigned DEFAULT NULL,
  `used_count` int(10) unsigned NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`promo_id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `promotions`
--

LOCK TABLES `promotions` WRITE;
/*!40000 ALTER TABLE `promotions` DISABLE KEYS */;
/*!40000 ALTER TABLE `promotions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `role_id` tinyint(3) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `route_stops`
--

DROP TABLE IF EXISTS `route_stops`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `route_stops` (
  `route_id` int(10) unsigned NOT NULL,
  `direction_id` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `stop_sequence` smallint(5) unsigned NOT NULL,
  `stop_id` int(10) unsigned NOT NULL,
  `distance_from_start_km` decimal(7,3) DEFAULT NULL,
  PRIMARY KEY (`route_id`,`direction_id`,`stop_sequence`),
  KEY `idx_rs_stop` (`stop_id`),
  CONSTRAINT `fk_rs_route` FOREIGN KEY (`route_id`) REFERENCES `routes` (`route_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rs_stop` FOREIGN KEY (`stop_id`) REFERENCES `stops` (`stop_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `route_stops`
--

LOCK TABLES `route_stops` WRITE;
/*!40000 ALTER TABLE `route_stops` DISABLE KEYS */;
/*!40000 ALTER TABLE `route_stops` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `routes`
--

DROP TABLE IF EXISTS `routes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `routes` (
  `route_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `mode_id` tinyint(3) unsigned NOT NULL,
  `short_name` varchar(20) NOT NULL,
  `long_name` varchar(160) NOT NULL,
  `color` char(7) NOT NULL DEFAULT '#0055AA',
  `text_color` char(7) NOT NULL DEFAULT '#FFFFFF',
  `description` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`route_id`),
  UNIQUE KEY `uq_route` (`mode_id`,`short_name`),
  CONSTRAINT `fk_routes_mode` FOREIGN KEY (`mode_id`) REFERENCES `transport_modes` (`mode_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `routes`
--

LOCK TABLES `routes` WRITE;
/*!40000 ALTER TABLE `routes` DISABLE KEYS */;
/*!40000 ALTER TABLE `routes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_calendars`
--

DROP TABLE IF EXISTS `service_calendars`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_calendars` (
  `service_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(80) NOT NULL,
  `monday` tinyint(1) NOT NULL DEFAULT 0,
  `tuesday` tinyint(1) NOT NULL DEFAULT 0,
  `wednesday` tinyint(1) NOT NULL DEFAULT 0,
  `thursday` tinyint(1) NOT NULL DEFAULT 0,
  `friday` tinyint(1) NOT NULL DEFAULT 0,
  `saturday` tinyint(1) NOT NULL DEFAULT 0,
  `sunday` tinyint(1) NOT NULL DEFAULT 0,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  PRIMARY KEY (`service_id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`end_date` >= `start_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_calendars`
--

LOCK TABLES `service_calendars` WRITE;
/*!40000 ALTER TABLE `service_calendars` DISABLE KEYS */;
/*!40000 ALTER TABLE `service_calendars` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_exceptions`
--

DROP TABLE IF EXISTS `service_exceptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_exceptions` (
  `service_id` int(10) unsigned NOT NULL,
  `exception_date` date NOT NULL,
  `exception_type` enum('added','removed') NOT NULL,
  PRIMARY KEY (`service_id`,`exception_date`),
  CONSTRAINT `fk_se_service` FOREIGN KEY (`service_id`) REFERENCES `service_calendars` (`service_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_exceptions`
--

LOCK TABLES `service_exceptions` WRITE;
/*!40000 ALTER TABLE `service_exceptions` DISABLE KEYS */;
/*!40000 ALTER TABLE `service_exceptions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `smart_cards`
--

DROP TABLE IF EXISTS `smart_cards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `smart_cards` (
  `card_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `customer_id` int(10) unsigned DEFAULT NULL,
  `card_number` varchar(30) NOT NULL,
  `balance` decimal(10,2) NOT NULL DEFAULT 0.00,
  `status` enum('inactive','active','blocked','lost','expired') NOT NULL DEFAULT 'inactive',
  `issued_at` datetime NOT NULL DEFAULT current_timestamp(),
  `expires_at` date DEFAULT NULL,
  PRIMARY KEY (`card_id`),
  UNIQUE KEY `card_number` (`card_number`),
  KEY `fk_sc_cust` (`customer_id`),
  CONSTRAINT `fk_sc_cust` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE SET NULL,
  CONSTRAINT `CONSTRAINT_1` CHECK (`balance` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `smart_cards`
--

LOCK TABLES `smart_cards` WRITE;
/*!40000 ALTER TABLE `smart_cards` DISABLE KEYS */;
/*!40000 ALTER TABLE `smart_cards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staff_accounts`
--

DROP TABLE IF EXISTS `staff_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `staff_accounts` (
  `staff_id` varchar(40) NOT NULL,
  `email` varchar(190) NOT NULL,
  `name` varchar(160) NOT NULL,
  `role` enum('admin','station') NOT NULL,
  `city` varchar(40) DEFAULT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `recovery_hash` char(64) DEFAULT NULL,
  `recovery_salt` char(32) DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`staff_id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staff_accounts`
--

LOCK TABLES `staff_accounts` WRITE;
/*!40000 ALTER TABLE `staff_accounts` DISABLE KEYS */;
INSERT INTO `staff_accounts` VALUES
('admin','admin@tariqi.dz','مدير المنصة','admin',NULL,'$2y$12$qZsWeKDgwV8byNrJ4Caf8eSkAdHfC/xu1jhXDB7Ow9rE5hIwEH02C','9d7b2851d681b3812cfb31049909bcf87eaba05bc64693df26569e0f0f488470','ff6dc097467837074402e64a3e1de26f',1),
('station-alger','gare.alger@stations.tariqi.dz','محطة الجزائر العاصمة','station','alger','$2y$12$i0bQjAABhHPEIMtkKiFAiOjXAmq5wa7p6Wu2oJyIniaR7yQs21v5a','df81f612c7e1f6e847ce2a593aee71f3776f51bb4d053b8d78a023ff82c10a87','e8c13f18840d50aaab577edf5376922b',1),
('station-oran','gare.oran@stations.tariqi.dz','محطة وهران','station','oran',NULL,NULL,NULL,1);
/*!40000 ALTER TABLE `staff_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stop_times`
--

DROP TABLE IF EXISTS `stop_times`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stop_times` (
  `trip_id` int(10) unsigned NOT NULL,
  `stop_sequence` smallint(5) unsigned NOT NULL,
  `stop_id` int(10) unsigned NOT NULL,
  `arrival_time` time NOT NULL,
  `departure_time` time NOT NULL,
  `platform` varchar(10) DEFAULT NULL,
  PRIMARY KEY (`trip_id`,`stop_sequence`),
  KEY `idx_st_stop_time` (`stop_id`,`departure_time`),
  CONSTRAINT `fk_st_stop` FOREIGN KEY (`stop_id`) REFERENCES `stops` (`stop_id`),
  CONSTRAINT `fk_st_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`trip_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stop_times`
--

LOCK TABLES `stop_times` WRITE;
/*!40000 ALTER TABLE `stop_times` DISABLE KEYS */;
/*!40000 ALTER TABLE `stop_times` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stops`
--

DROP TABLE IF EXISTS `stops`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stops` (
  `stop_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(20) NOT NULL,
  `name` varchar(120) NOT NULL,
  `stop_type` enum('stop','station','terminal','port') NOT NULL DEFAULT 'stop',
  `parent_stop_id` int(10) unsigned DEFAULT NULL,
  `zone_id` smallint(5) unsigned DEFAULT NULL,
  `latitude` decimal(9,6) NOT NULL,
  `longitude` decimal(9,6) NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `wheelchair_accessible` tinyint(1) NOT NULL DEFAULT 0,
  `has_shelter` tinyint(1) NOT NULL DEFAULT 0,
  `has_ticket_machine` tinyint(1) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`stop_id`),
  UNIQUE KEY `code` (`code`),
  KEY `fk_stops_parent` (`parent_stop_id`),
  KEY `fk_stops_zone` (`zone_id`),
  KEY `idx_stops_name` (`name`),
  KEY `idx_stops_geo` (`latitude`,`longitude`),
  CONSTRAINT `fk_stops_parent` FOREIGN KEY (`parent_stop_id`) REFERENCES `stops` (`stop_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_stops_zone` FOREIGN KEY (`zone_id`) REFERENCES `zones` (`zone_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stops`
--

LOCK TABLES `stops` WRITE;
/*!40000 ALTER TABLE `stops` DISABLE KEYS */;
/*!40000 ALTER TABLE `stops` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transport_modes`
--

DROP TABLE IF EXISTS `transport_modes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `transport_modes` (
  `mode_id` tinyint(3) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(20) NOT NULL,
  `name` varchar(60) NOT NULL,
  `icon` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`mode_id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transport_modes`
--

LOCK TABLES `transport_modes` WRITE;
/*!40000 ALTER TABLE `transport_modes` DISABLE KEYS */;
/*!40000 ALTER TABLE `transport_modes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trips`
--

DROP TABLE IF EXISTS `trips`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `trips` (
  `trip_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `route_id` int(10) unsigned NOT NULL,
  `service_id` int(10) unsigned NOT NULL,
  `direction_id` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `headsign` varchar(120) DEFAULT NULL,
  `vehicle_id` int(10) unsigned DEFAULT NULL,
  `driver_id` int(10) unsigned DEFAULT NULL,
  `wheelchair_accessible` tinyint(1) NOT NULL DEFAULT 0,
  `bikes_allowed` tinyint(1) NOT NULL DEFAULT 0,
  `is_reservable` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`trip_id`),
  KEY `fk_trip_service` (`service_id`),
  KEY `fk_trip_vehicle` (`vehicle_id`),
  KEY `fk_trip_driver` (`driver_id`),
  KEY `idx_trip_route` (`route_id`,`direction_id`),
  CONSTRAINT `fk_trip_driver` FOREIGN KEY (`driver_id`) REFERENCES `employees` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trip_route` FOREIGN KEY (`route_id`) REFERENCES `routes` (`route_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_trip_service` FOREIGN KEY (`service_id`) REFERENCES `service_calendars` (`service_id`),
  CONSTRAINT `fk_trip_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`vehicle_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trips`
--

LOCK TABLES `trips` WRITE;
/*!40000 ALTER TABLE `trips` DISABLE KEYS */;
/*!40000 ALTER TABLE `trips` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicle_positions`
--

DROP TABLE IF EXISTS `vehicle_positions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicle_positions` (
  `position_id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `vehicle_id` int(10) unsigned NOT NULL,
  `trip_id` int(10) unsigned DEFAULT NULL,
  `latitude` decimal(9,6) NOT NULL,
  `longitude` decimal(9,6) NOT NULL,
  `speed_kmh` decimal(5,1) DEFAULT NULL,
  `occupancy` enum('empty','many_seats','few_seats','standing_only','full') DEFAULT NULL,
  `delay_seconds` int(11) NOT NULL DEFAULT 0,
  `recorded_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`position_id`),
  KEY `fk_vp_trip` (`trip_id`),
  KEY `idx_vp_vehicle_time` (`vehicle_id`,`recorded_at`),
  CONSTRAINT `fk_vp_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`trip_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_vp_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`vehicle_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicle_positions`
--

LOCK TABLES `vehicle_positions` WRITE;
/*!40000 ALTER TABLE `vehicle_positions` DISABLE KEYS */;
/*!40000 ALTER TABLE `vehicle_positions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicle_types`
--

DROP TABLE IF EXISTS `vehicle_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicle_types` (
  `type_id` smallint(5) unsigned NOT NULL AUTO_INCREMENT,
  `mode_id` tinyint(3) unsigned NOT NULL,
  `name` varchar(80) NOT NULL,
  `manufacturer` varchar(80) DEFAULT NULL,
  `model` varchar(80) DEFAULT NULL,
  `seats` smallint(5) unsigned NOT NULL DEFAULT 0,
  `standing_places` smallint(5) unsigned NOT NULL DEFAULT 0,
  `energy` enum('diesel','electric','hybrid','gas','hydrogen','other') NOT NULL DEFAULT 'diesel',
  PRIMARY KEY (`type_id`),
  KEY `fk_vt_mode` (`mode_id`),
  CONSTRAINT `fk_vt_mode` FOREIGN KEY (`mode_id`) REFERENCES `transport_modes` (`mode_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicle_types`
--

LOCK TABLES `vehicle_types` WRITE;
/*!40000 ALTER TABLE `vehicle_types` DISABLE KEYS */;
/*!40000 ALTER TABLE `vehicle_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicles`
--

DROP TABLE IF EXISTS `vehicles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicles` (
  `vehicle_id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `type_id` smallint(5) unsigned NOT NULL,
  `fleet_number` varchar(20) NOT NULL,
  `plate_number` varchar(20) DEFAULT NULL,
  `acquisition_date` date DEFAULT NULL,
  `wheelchair_accessible` tinyint(1) NOT NULL DEFAULT 0,
  `has_wifi` tinyint(1) NOT NULL DEFAULT 0,
  `has_air_conditioning` tinyint(1) NOT NULL DEFAULT 0,
  `status` enum('in_service','maintenance','out_of_service','retired') NOT NULL DEFAULT 'in_service',
  `odometer_km` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`vehicle_id`),
  UNIQUE KEY `fleet_number` (`fleet_number`),
  UNIQUE KEY `plate_number` (`plate_number`),
  KEY `fk_veh_type` (`type_id`),
  CONSTRAINT `fk_veh_type` FOREIGN KEY (`type_id`) REFERENCES `vehicle_types` (`type_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicles`
--

LOCK TABLES `vehicles` WRITE;
/*!40000 ALTER TABLE `vehicles` DISABLE KEYS */;
/*!40000 ALTER TABLE `vehicles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `zone_fares`
--

DROP TABLE IF EXISTS `zone_fares`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `zone_fares` (
  `product_id` int(10) unsigned NOT NULL,
  `origin_zone_id` smallint(5) unsigned NOT NULL,
  `destination_zone_id` smallint(5) unsigned NOT NULL,
  `price` decimal(10,2) NOT NULL,
  PRIMARY KEY (`product_id`,`origin_zone_id`,`destination_zone_id`),
  KEY `fk_zf_o` (`origin_zone_id`),
  KEY `fk_zf_d` (`destination_zone_id`),
  CONSTRAINT `fk_zf_d` FOREIGN KEY (`destination_zone_id`) REFERENCES `zones` (`zone_id`),
  CONSTRAINT `fk_zf_o` FOREIGN KEY (`origin_zone_id`) REFERENCES `zones` (`zone_id`),
  CONSTRAINT `fk_zf_prod` FOREIGN KEY (`product_id`) REFERENCES `fare_products` (`product_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zone_fares`
--

LOCK TABLES `zone_fares` WRITE;
/*!40000 ALTER TABLE `zone_fares` DISABLE KEYS */;
/*!40000 ALTER TABLE `zone_fares` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `zones`
--

DROP TABLE IF EXISTS `zones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `zones` (
  `zone_id` smallint(5) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(80) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`zone_id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zones`
--

LOCK TABLES `zones` WRITE;
/*!40000 ALTER TABLE `zones` DISABLE KEYS */;
/*!40000 ALTER TABLE `zones` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'transit_db'
--

--
-- Dumping routines for database 'transit_db'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-24 11:06:38
