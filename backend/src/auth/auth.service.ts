import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { UsersService } from '../users/users.service';
import { EmailService } from '../email/email.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshToken } from './entities/refresh-token.entity';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private emailService: EmailService,
    @InjectRepository(RefreshToken)
    private refreshTokenRepository: Repository<RefreshToken>,
  ) {}

  async register(registerDto: RegisterDto) {
    // Check if user already exists
    const existingUser = await this.usersService.findByEmail(registerDto.email);
    if (existingUser) {
      throw new UnauthorizedException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);
    const emailVerificationToken = randomBytes(32).toString('hex');
    
    const user = await this.usersService.create({
      ...registerDto,
      password: hashedPassword,
      emailVerified: false,
      emailVerificationToken,
    });

    // Send verification email
    try {
      await this.emailService.sendVerificationEmail(user.email, emailVerificationToken, user.name);
    } catch (error) {
      // Log error but don't fail registration
      console.error('Failed to send verification email:', error);
    }

    const tokens = await this.generateTokens(user);
    
    // Save refresh token
    await this.saveRefreshToken(user.id, tokens.refreshToken);

    return { 
      user: { ...user, password: undefined }, // Don't return password
      ...tokens,
      emailVerificationToken: process.env.NODE_ENV === 'development' ? emailVerificationToken : undefined, // Only in dev
    };
  }

  async verifyEmail(token: string): Promise<{ success: boolean }> {
    const user = await this.usersService.findByVerificationToken(token);
    if (!user) {
      throw new UnauthorizedException('Invalid verification token');
    }

    await this.usersService.update(user.id, {
      emailVerified: true,
      emailVerificationToken: null,
    });

    // Send welcome email
    try {
      await this.emailService.sendWelcomeEmail(user.email, user.name);
    } catch (error) {
      // Log error but don't fail verification
      console.error('Failed to send welcome email:', error);
    }

    return { success: true };
  }

  async resendVerificationEmail(email: string): Promise<{ success: boolean }> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      // Don't reveal if email exists
      return { success: true };
    }

    if (user.emailVerified) {
      return { success: true };
    }

    const emailVerificationToken = randomBytes(32).toString('hex');
    await this.usersService.update(user.id, { emailVerificationToken });

    // Send verification email
    try {
      await this.emailService.sendVerificationEmail(user.email, emailVerificationToken, user.name);
    } catch (error) {
      // Log error but don't fail the request
      console.error('Failed to send verification email:', error);
    }

    return { success: true };
  }

  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmail(loginDto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokens(user);
    
    // Save refresh token
    await this.saveRefreshToken(user.id, tokens.refreshToken);

    return { user, ...tokens };
  }

  async refreshToken(refreshTokenString: string) {
    try {
      // Verify token
      const payload = this.jwtService.verify(refreshTokenString);
      
      // Find token in database
      const storedToken = await this.refreshTokenRepository.findOne({
        where: { token: refreshTokenString },
        relations: ['user'],
      });

      if (!storedToken || storedToken.isRevoked || storedToken.expiresAt < new Date()) {
        throw new UnauthorizedException('Invalid or expired refresh token');
      }

      // If token was already replaced, revoke all tokens in chain
      if (storedToken.replacedByTokenId) {
        await this.revokeTokenChain(storedToken.id);
        throw new UnauthorizedException('Token has been replaced');
      }

      const user = storedToken.user || await this.usersService.findOne(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Revoke old token
      storedToken.isRevoked = true;
      await this.refreshTokenRepository.save(storedToken);

      // Generate new tokens
      const tokens = await this.generateTokens(user);
      
      // Store new refresh token and link it to old one
      const newRefreshToken = await this.saveRefreshToken(
        user.id,
        tokens.refreshToken,
        storedToken.id,
      );

      return {
        ...tokens,
        refreshTokenId: newRefreshToken.id,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async generateTokens(user: any) {
    const payload = { sub: user.id, email: user.email };
    const accessToken = this.jwtService.sign(payload, { expiresIn: '15m' });
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '7d' });
    
    return {
      accessToken,
      refreshToken,
    };
  }

  private async saveRefreshToken(
    userId: string,
    token: string,
    replacedTokenId?: string,
  ): Promise<RefreshToken> {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    const refreshToken = this.refreshTokenRepository.create({
      token,
      userId,
      expiresAt,
      replacedByTokenId: replacedTokenId,
    });

    return this.refreshTokenRepository.save(refreshToken);
  }

  private async revokeTokenChain(tokenId: string): Promise<void> {
    const token = await this.refreshTokenRepository.findOne({
      where: { id: tokenId },
    });

    if (token && !token.isRevoked) {
      token.isRevoked = true;
      await this.refreshTokenRepository.save(token);

      // Recursively revoke replacement tokens
      if (token.replacedByTokenId) {
        await this.revokeTokenChain(token.replacedByTokenId);
      }
    }
  }

  async validateUser(userId: string) {
    return this.usersService.findOne(userId);
  }
}

