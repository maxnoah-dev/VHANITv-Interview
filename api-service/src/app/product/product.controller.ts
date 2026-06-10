import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { ProductService, ProductQueryParams } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { FilesInterceptor } from '@nestjs/platform-express';
import { MerchantOwnershipPipe } from '../common/pipes/merchant-ownership.pipe';
import { PaginationDto } from '../common/dto/pagination.dto';

@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  // ---- Public B2C Listing ----
  @Get('public')
  findAllPublic(@Query() query: ProductQueryParams) {
    return this.productService.findAllPublic(query);
  }

  @Get('public/:id')
  findOnePublic(@Param('id') externalId: string) {
    return this.productService.findOnePublic(externalId);
  }

  // ---- Merchant Product Management ----
  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('product:create')
  @UseInterceptors(FilesInterceptor('images', 10))
  async create(
    @Request() req,
    @Query('merchantId') merchantId: string,
    @Body(MerchantOwnershipPipe) createProductDto: CreateProductDto,
    @UploadedFiles() files: Array<Express.Multer.File>,
  ) {
    return this.productService.create(createProductDto, req.user.userId, files);
  }

  @Get('merchant/:merchantId')
  findAllByMerchant(
    @Param('merchantId') merchantId: string,
    @Query() paginationDto: ProductQueryParams,
  ) {
    return this.productService.findAllByMerchant(merchantId, paginationDto);
  }

  @Get(':id')
  findOne(@Param('id') externalId: string) {
    return this.productService.findOne(externalId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('product:update')
  update(
    @Request() req,
    @Param('id') externalId: string,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productService.update(externalId, updateProductDto, req.user.userId);
  }

  @Patch(':id/toggle-status')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('product:update')
  toggleStatus(
    @Request() req,
    @Param('id') externalId: string,
    @Body('isActive') isActive: boolean,
  ) {
    return this.productService.toggleStatus(externalId, req.user.userId, isActive);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('product:delete')
  remove(@Request() req, @Param('id') externalId: string) {
    return this.productService.remove(externalId, req.user.userId);
  }
}
