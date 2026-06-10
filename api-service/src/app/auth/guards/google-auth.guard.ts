import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  private readonly isConfigured: boolean;

  constructor() {
    super();
    this.isConfigured = !!(
      process.env['GOOGLE_CLIENT_ID'] &&
      process.env['GOOGLE_CLIENT_ID'] !== 'dummy-google-client-id' &&
      process.env['GOOGLE_CLIENT_SECRET'] &&
      process.env['GOOGLE_CLIENT_SECRET'] !== 'dummy-google-client-secret'
    );
  }

  private readonly productionDomains: string[] = (
    process.env['PRODUCTION_DOMAINS'] || ''
  )
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean);

  private getOriginFromHost(request: Request): string {
    const host = request.get('host') || 'localhost:4200';

    const isProductionDomain = this.productionDomains.some((domain) =>
      host.includes(domain)
    );

    let protocol: string;
    if (isProductionDomain) {
      protocol = 'https';
    } else {
      protocol =
        request.secure || request.get('x-forwarded-proto') === 'https'
          ? 'https'
          : 'http';
    }

    return `${protocol}://${host}`;
  }

  canActivate(context: ExecutionContext) {
    if (!this.isConfigured) {
      return false;
    }
    return super.canActivate(context);
  }

  getAuthenticateOptions(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    const origin = this.getOriginFromHost(request);

    return {
      callbackURL: `${origin}/api/auth/google/callback`,
    };
  }

  handleRequest<TUser = unknown>(err: Error | null, user: TUser): TUser {
    if (err || !user) {
      throw err;
    }
    return user;
  }
}
