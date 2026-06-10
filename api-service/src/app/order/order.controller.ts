import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { CreateOrderDto, OrderQueryDto } from './dto/create-order.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  create(@Request() req, @Body() createOrderDto: CreateOrderDto) {
    return this.orderService.create(createOrderDto, req.user.userId);
  }

  @Get()
  findAll(@Request() req, @Query() query: OrderQueryDto) {
    const { page, limit, status } = query;
    return this.orderService.findAllByUser(
      req.user.userId,
      page ? parseInt(String(page), 10) : 1,
      limit ? parseInt(String(limit), 10) : 10,
      status
    );
  }

  @Get(':id')
  findOne(@Request() req, @Param('id') externalId: string) {
    return this.orderService.findOneByUser(externalId, req.user.userId);
  }
}
