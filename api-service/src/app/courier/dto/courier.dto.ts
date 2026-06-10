import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateCourierDto {
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @IsString()
  @IsNotEmpty()
  vehicleType: string;

  @IsString()
  @IsOptional()
  licensePlate?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  district?: string;
}

export class CourierQueryDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  fromDate?: string;

  @IsOptional()
  @IsString()
  toDate?: string;

  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  limit?: string;

  get skip(): number {
    const page = parseInt(this.page ?? '1', 10);
    const limit = parseInt(this.limit ?? '10', 10);
    return (page - 1) * limit;
  }
}

export class CourierListResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export class ApproveCourierDto {}

export class RejectCourierDto {
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class CourierRegistrationDto {
  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsNotEmpty()
  code: string;

  @IsString()
  @IsNotEmpty()
  fullName: string;

  @IsString()
  @IsNotEmpty()
  vehicleType: string;
}
