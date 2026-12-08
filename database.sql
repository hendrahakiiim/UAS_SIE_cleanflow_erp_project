CREATE DATABASE IF NOT EXISTS cleanflow_erp
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cleanflow_erp;

-- Menyimpan seluruh data ERP demo dalam satu dokumen JSON.
-- Struktur data mengikuti modul pada aplikasi CleanFlow ERP.
CREATE TABLE IF NOT EXISTS app_state (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  data_json LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP
);
