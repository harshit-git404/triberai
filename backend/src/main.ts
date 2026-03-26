import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import helmet from 'helmet';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { EmailService } from './email/email.service';

/** Secrets/integrations that MUST be set before going to production. */
const REQUIRED_PROD_VARS = [
  'JWT_SECRET',
  'DB_HOST',
  'DB_PASSWORD',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];

function validateProductionEnv(logger: Logger): void {
  if (process.env.NODE_ENV !== 'production') return;
  const missing = REQUIRED_PROD_VARS.filter((v) => !process.env[v]);
  if (missing.length > 0) {
    logger.error(
      `Missing required production environment variables: ${missing.join(', ')}. Shutting down.`,
    );
    process.exit(1);
  }
}

async function bootstrap() {
  console.log("=============== BACKEND SERVER STARTING ===============");
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');
  app.useLogger(logger);

  // Fail fast if required production env vars are missing
  validateProductionEnv(logger);

  // Security middleware - Helmet.js
  app.use(helmet());

  // Enable CORS with specific origins (not wildcard)
  const allowedOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',')
    : ['http://localhost:3000', 'http://localhost:5173'];
  
  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, Postman, etc.)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Global exception filter
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Global prefix
  app.setGlobalPrefix('api');

  // Serve static files for uploads in development only.
  // In production all file uploads go through Cloudinary (memoryStorage + CloudinaryService).
  // Never serve the local uploads/ folder in production — use Cloudinary URLs directly.
  if (process.env.NODE_ENV === 'development') {
    const express = require('express');
    app.use('/uploads', express.static('uploads'));
  } else if (!process.env.CLOUDINARY_CLOUD_NAME) {
    logger.warn(
      'CLOUDINARY_CLOUD_NAME is not set. Avatar uploads will fail in production.',
    );
  }

  // Verify email service connection on startup
  if (process.env.EMAIL_ENABLED === 'true') {
    try {
      const emailService = app.get(EmailService);
      const isConnected = await emailService.verifyConnection();
      if (isConnected) {
        console.log('✅ Email service connected successfully');
      } else {
        console.warn('⚠️  Email service connection failed - check your configuration');
      }
    } catch (error) {
      console.warn('⚠️  Email service not available:', error.message);
    }
  }

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
}

bootstrap();
