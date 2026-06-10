import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@vhandelivery/shared-ui';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  DataTableComponent,
  TableCellDirective,
  MobileCardDirective,
  ActionMenuDirective,
} from '../../../../shared/components/data-table/data-table.component';
import {
  TablePagination,
  TablePageEvent,
  TableHeaderActionEvent,
  TableHeaderSearchEvent,
} from '../../../../shared/interfaces/table.interface';
import { StatisticCardComponent } from '../../../../shared/components/statistic-card/statistic-card.component';
import { GlobalModalService } from '../../../../shared/components/global-modal/global-modal.service';
import {
  Courier,
  CourierApiResponse,
  COURIER_STATUS,
  generateCourierInitials,
  generateCourierInitialsColor,
  mapVehicleType,
  mapCourierStatus,
} from './courier.interface';
import {
  COURIERS_TABLE_CONFIG,
  COURIERS_TABLE_HEADER_CONFIG,
} from './couriers.config';
import { CourierService } from './courier.service';

@Component({
  selector: 'app-couriers',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslatePipe,
    DataTableComponent,
    TableCellDirective,
    MobileCardDirective,
    ActionMenuDirective,
    StatisticCardComponent,
  ],
  templateUrl: './couriers.component.html',
  styleUrl: './couriers.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CouriersComponent implements OnInit {
  private readonly courierService = inject(CourierService);
  private readonly modalService = inject(GlobalModalService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isLoading = signal(false);
  readonly couriers = signal<Courier[]>([]);
  readonly tableConfig = COURIERS_TABLE_CONFIG;
  readonly tableHeaderConfig = COURIERS_TABLE_HEADER_CONFIG;

  readonly pagination = signal<TablePagination>({
    page: 1,
    pageSize: 10,
    total: 0,
    pageSizeOptions: [10, 20, 50],
  });

  readonly statusFilter = signal<string>('');
  readonly searchTerm = signal('');
  readonly activeMobileMenuId = signal<string | null>(null);

  // Reject modal state
  readonly isRejectModalOpen = signal(false);
  readonly rejectReason = signal('');
  readonly rejectLoading = signal(false);
  private rejectTargetCourier = signal<Courier | null>(null);

  // Approve loading state per courier
  readonly approvingIds = signal<Set<string>>(new Set());
  readonly rejectingIds = signal<Set<string>>(new Set());

  @HostListener('document:click', ['$event'])
  onDocumentClick(): void {
    this.activeMobileMenuId.set(null);
  }

  ngOnInit(): void {
    this.loadCouriers();
  }

  private loadCouriers(): void {
    this.isLoading.set(true);

    const pag = this.pagination();
    const status = this.statusFilter() || undefined;

    this.courierService
      .findAll({
        page: pag.page,
        limit: pag.pageSize,
        status: status,
        search: this.searchTerm() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          const mapped = response.data.map((item) =>
            this.mapApiResponseToCourier(item)
          );
          this.couriers.set(mapped);

          this.pagination.update((prev) => ({
            ...prev,
            total: response.total,
          }));

          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Failed to load couriers:', error);
          this.isLoading.set(false);
        },
      });
  }

  private mapApiResponseToCourier(item: CourierApiResponse): Courier {
    return {
      id: item.externalId,
      code: item.externalId.toUpperCase(),
      fullName: item.fullName,
      initials: generateCourierInitials(item.fullName),
      initialsColor: generateCourierInitialsColor(item.fullName),
      phone: item.phone ?? '',
      email: item.email ?? '',
      vehicleType: mapVehicleType(item.vehicleType),
      licensePlate: item.licensePlate ?? '',
      city: item.city ?? '',
      district: item.district ?? '',
      status: mapCourierStatus(item.status),
      rejectionReason: item.rejectionReason ?? null,
      isOnline: item.isOnline,
      createdAt: new Date(item.createdAt).toISOString().split('T')[0],
      ownerEmail: item.ownerEmail ?? null,
      ownerPhone: item.ownerPhone ?? null,
      orderCount: item.orderCount ?? 0,
    };
  }

  onPageChange(event: TablePageEvent): void {
    this.pagination.update((prev) => ({
      ...prev,
      page: event.page,
    }));
    this.loadCouriers();
  }

  onHeaderSearch(event: TableHeaderSearchEvent): void {
    this.searchTerm.set(event.query);
    this.pagination.update((prev) => ({ ...prev, page: 1 }));
    this.loadCouriers();
  }

  onHeaderAction(event: TableHeaderActionEvent): void {
    console.log('Header action:', event.actionId);
  }

  onHeaderFilter(event: { filterId: string; value?: unknown }): void {
    if (event.filterId === 'status') {
      this.statusFilter.set((event.value as string) ?? '');
      this.pagination.update((prev) => ({ ...prev, page: 1 }));
      this.loadCouriers();
    }
  }

  toggleMobileMenu(event: Event, courierId: string): void {
    event.stopPropagation();
    this.activeMobileMenuId.update((current) =>
      current === courierId ? null : courierId
    );
  }

  onMenuAction(action: string, courier: Courier): void {
    console.log(`Menu action: ${action}`, courier);
    this.activeMobileMenuId.set(null);
  }

  onApprove(courier: Courier): void {
    this.modalService.showConfirmation(
      'admin.users.couriers.approve.confirmTitle',
      `admin.users.couriers.approve.confirmMessage`,
      () => this.executeApprove(courier)
    );
  }

  private executeApprove(courier: Courier): void {
    this.approvingIds.update((ids) => {
      const next = new Set(ids);
      next.add(courier.id);
      return next;
    });

    this.courierService
      .approve(courier.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.approvingIds.update((ids) => {
            const next = new Set(ids);
            next.delete(courier.id);
            return next;
          });

          this.couriers.update((list) =>
            list.filter((c) => c.id !== courier.id)
          );
          this.pagination.update((prev) => ({
            ...prev,
            total: prev.total - 1,
          }));

          this.modalService.showSuccess(
            'common.status.success',
            'admin.users.couriers.approve.success'
          );
        },
        error: (error) => {
          this.approvingIds.update((ids) => {
            const next = new Set(ids);
            next.delete(courier.id);
            return next;
          });

          this.modalService.showError(
            'common.status.error',
            error?.error?.message ?? 'admin.users.couriers.approve.error'
          );
        },
      });
  }

  onRejectClick(courier: Courier): void {
    this.rejectTargetCourier.set(courier);
    this.rejectReason.set('');
    this.isRejectModalOpen.set(true);
    this.activeMobileMenuId.set(null);
  }

  closeRejectModal(): void {
    this.isRejectModalOpen.set(false);
    this.rejectTargetCourier.set(null);
    this.rejectReason.set('');
  }

  submitReject(): void {
    const courier = this.rejectTargetCourier();
    const reason = this.rejectReason();

    if (!reason || reason.trim().length < 10) {
      return;
    }

    this.rejectLoading.set(true);

    this.courierService
      .reject(courier!.id, reason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.rejectLoading.set(false);
          this.closeRejectModal();

          this.couriers.update((list) =>
            list.filter((c) => c.id !== courier!.id)
          );
          this.pagination.update((prev) => ({
            ...prev,
            total: prev.total - 1,
          }));

          this.modalService.showSuccess(
            'common.status.success',
            'admin.users.couriers.reject.success'
          );
        },
        error: (error) => {
          this.rejectLoading.set(false);
          this.modalService.showError(
            'common.status.error',
            error?.error?.message ?? 'admin.users.couriers.reject.error'
          );
        },
      });
  }

  isApproving(courierId: string): boolean {
    return this.approvingIds().has(courierId);
  }

  isRejecting(courierId: string): boolean {
    return this.rejectingIds().has(courierId);
  }
}
