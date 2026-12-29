-- SQL Migration: Add name field to Users table
-- Date: 2026-08-17
-- Description: Add 'name' column to Users table for sub-user feature

-- Alter Users table to add name column if it doesn't exist
ALTER TABLE `Users` ADD COLUMN IF NOT EXISTS `name` VARCHAR(255) NULL AFTER `id`;

-- Update any NULL names with empty strings
UPDATE `Users` SET `name` = '' WHERE `name` IS NULL;

-- Verify the migration
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Users' AND TABLE_SCHEMA = DATABASE();
