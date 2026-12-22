-- Run after transit_db.sql and agency_extension.sql.
CREATE TABLE IF NOT EXISTS staff_accounts (
 staff_id VARCHAR(40) PRIMARY KEY, email VARCHAR(190) NOT NULL UNIQUE,
 name VARCHAR(160) NOT NULL, role ENUM('admin','station') NOT NULL,
 city VARCHAR(40) NULL, password_hash VARCHAR(255) NULL,
 recovery_hash CHAR(64) NULL, recovery_salt CHAR(32) NULL,
 active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS management_records (
 record_key VARCHAR(50) PRIMARY KEY, payload JSON NOT NULL,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO staff_accounts(staff_id,email,name,role,city) VALUES
 ('admin','admin@tariqi.dz','مدير المنصة','admin',NULL),
 ('station-alger','gare.alger@stations.tariqi.dz','محطة الجزائر العاصمة','station','alger'),
 ('station-oran','gare.oran@stations.tariqi.dz','محطة وهران','station','oran');
