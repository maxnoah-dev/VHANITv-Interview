import { COURIER_STATUS } from './courier.interface';
import { TableConfig, TableHeaderConfig } from '../../../../shared/interfaces/table.interface';

export const COURIERS_TABLE_CONFIG: TableConfig = {
  id: 'couriers-table',
  columns: [
    {
      key: 'fullName',
      labelKey: 'admin.users.couriers.fullName',
      width: '200px',
      sortable: true,
      type: 'avatar',
    },
    {
      key: 'phone',
      labelKey: 'admin.users.couriers.phone',
      width: '130px',
    },
    {
      key: 'vehicleType',
      labelKey: 'admin.users.couriers.vehicleType',
      width: '120px',
    },
    {
      key: 'city',
      labelKey: 'admin.users.couriers.city',
      width: '120px',
    },
    {
      key: 'createdAt',
      labelKey: 'admin.users.couriers.registeredAt',
      width: '130px',
      type: 'date',
      dateFormat: 'dd/MM/yyyy',
      sortable: true,
    },
    {
      key: 'status',
      labelKey: 'admin.users.couriers.status',
      width: '120px',
      type: 'status',
      statusConfig: {
        [COURIER_STATUS.PENDING]: {
          labelKey: 'admin.users.couriers.status.pending',
          variant: 'warning',
        },
        [COURIER_STATUS.APPROVED]: {
          labelKey: 'admin.users.couriers.status.approved',
          variant: 'success',
        },
        [COURIER_STATUS.REJECTED]: {
          labelKey: 'admin.users.couriers.status.rejected',
          variant: 'error',
        },
      },
    },
  ],
  rowIdKey: 'id',
  clickable: false,
  hoverable: true,
  loading: false,
  emptyState: {
    titleKey: 'admin.users.couriers.empty.title',
    descriptionKey: 'admin.users.couriers.empty.description',
  },
};

export const COURIERS_TABLE_HEADER_CONFIG: TableHeaderConfig = {
  show: true,
  title: {
    labelKey: 'admin.users.couriers.title',
    showCount: true,
  },
  search: {
    enabled: true,
    placeholderKey: 'admin.users.couriers.search.placeholder',
    minWidth: '280px',
  },
  filters: [
    {
      id: 'status',
      labelKey: 'admin.users.couriers.filter.status',
      type: 'dropdown',
    },
    {
      id: 'date',
      labelKey: 'admin.users.couriers.filter.date',
      type: 'button',
    },
  ],
};
