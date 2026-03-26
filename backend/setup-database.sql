-- SocialAI Database Setup Script
-- Run this script in PostgreSQL to create the database

-- Create database (run as postgres user)
CREATE DATABASE socialai;

-- Connect to the database
\c socialai

-- Note: TypeORM will automatically create tables based on entities
-- when synchronize is set to true in development mode
-- Tables will be created automatically when you start the backend server

-- If you need to manually verify, you can check:
-- \dt (to list tables)

-- To drop and recreate (use with caution):
-- DROP DATABASE IF EXISTS socialai;
-- CREATE DATABASE socialai;







