#!/bin/bash

# SocialAI Database Setup Script
# This script creates the PostgreSQL database for SocialAI

echo "Setting up SocialAI database..."

# Set PostgreSQL connection details
export PGPASSWORD=1234

# Create database
psql -U postgres -h localhost -c "CREATE DATABASE socialai;" 2>/dev/null || echo "Database 'socialai' already exists or error occurred"

# Verify database creation
psql -U postgres -h localhost -lqt | cut -d \| -f 1 | grep -qw socialai && echo "✓ Database 'socialai' created successfully" || echo "✗ Database creation failed"

echo "Database setup complete!"
echo "Note: Tables will be created automatically by TypeORM when you start the backend server."







