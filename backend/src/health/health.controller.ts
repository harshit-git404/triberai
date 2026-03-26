import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  async getHealth() {
    let db: { status: 'up' | 'down' } = { status: 'down' };
    try {
      await this.dataSource.query('SELECT 1');
      db = { status: 'up' };
    } catch (e) {
      db = { status: 'down' };
    }
    return {
      ok: true,
      db,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }
}
