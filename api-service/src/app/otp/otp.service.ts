import {
  Injectable,
  BadRequestException,
  Logger,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { RequestOtpDto, VerifyOtpDto } from './dto/otp.dto';
import { JwtService } from '@nestjs/jwt';
import { AUTH_MESSAGES } from '../common/constants/messages.constant';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async requestOtp(dto: RequestOtpDto) {
    const phone = dto.phone;

    const attemptsKey = `otp_attempts:${phone}`;
    const attempts = await this.prisma.otpVerification.count({
      where: {
        phone,
        createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
      },
    });

    if (attempts >= 5) {
      throw new ConflictException(
        'Too many OTP requests. Please try again after 15 minutes.',
      );
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this.prisma.otpVerification.create({
      data: {
        phone,
        code,
        expiresAt,
      },
    });

    if (process.env.NODE_ENV !== 'production') {
      this.logger.debug(`OTP generated for ${phone}`);
    }

    return { message: AUTH_MESSAGES.OTP_SENT_SUCCESSFULLY };
  }

  async verifyOtp(dto: VerifyOtpDto, type: string) {
    const existingAttempts = await this.prisma.otpVerification.count({
      where: {
        phone: dto.phone,
        expiresAt: { gt: new Date() },
      },
    });

    if (existingAttempts >= 10) {
      throw new ConflictException(
        'Too many failed attempts. Please request a new OTP.',
      );
    }

    const record = await this.prisma.$transaction(async (tx) => {
      const found = await tx.otpVerification.findFirst({
        where: {
          phone: dto.phone,
          code: dto.code,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!found || found.verified) {
        return null;
      }

      await tx.otpVerification.update({
        where: { id: found.id },
        data: { verified: true },
      });

      return found;
    });

    if (!record) {
      throw new BadRequestException(AUTH_MESSAGES.INVALID_OR_EXPIRED_OTP);
    }

    const payload = { phone: dto.phone, type };
    const token = this.jwtService.sign(payload, { expiresIn: '15m' });

    return {
      message: AUTH_MESSAGES.OTP_VERIFIED_SUCCESSFULLY,
      verificationToken: token,
    };
  }
}
