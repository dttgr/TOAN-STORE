/**
 * Engine Tự động Điều phối Kho hàng (Auto Warehouse Allocation Engine)
 * Khớp địa chỉ nhận hàng của khách hàng với Kho hàng gần nhất để tối ưu thời gian & phí ship.
 */

export interface WarehouseOption {
  id: number;
  name: string;
  location: string;
  is_active: number;
  availableStock?: number;
}

const NORTH_PROVINCES = [
  'Hà Nội',
  'Hải Phòng',
  'Quảng Ninh',
  'Bắc Ninh',
  'Hải Dương',
  'Hưng Yên',
  'Vĩnh Phúc',
  'Thái Nguyên',
  'Nam Định',
  'Thái Bình',
  'Ninh Bình',
  'Phú Thọ',
  'Bắc Giang',
  'Hà Nam',
];

const CENTRAL_PROVINCES = [
  'Đà Nẵng',
  'Thừa Thiên Huế',
  'Quảng Nam',
  'Quảng Ngãi',
  'Bình Định',
  'Phú Yên',
  'Khánh Hòa',
  'Thanh Hóa',
  'Nghệ An',
  'Hà Tĩnh',
];

export function findBestWarehouse(
  cityOrProvince: string,
  warehouses: WarehouseOption[]
): WarehouseOption | null {
  const activeWarehouses = warehouses.filter((w) => w.is_active === 1);
  if (activeWarehouses.length === 0) return null;

  // Nếu có thông tin tồn kho, ưu tiên tuyệt đối các kho CÒN HÀNG (availableStock > 0)
  const stockedWarehouses = activeWarehouses.filter(
    (w) => w.availableStock === undefined || w.availableStock > 0
  );
  const candidateWarehouses = stockedWarehouses.length > 0 ? stockedWarehouses : activeWarehouses;

  const addressClean = (cityOrProvince || '').toLowerCase().trim();

  // 1. Kiểm tra nếu khách hàng ở Miền Bắc -> Chọn Kho Miền Bắc / Hà Nội nếu có
  const isNorth = NORTH_PROVINCES.some((p) => addressClean.includes(p.toLowerCase()));
  if (isNorth) {
    const northWarehouse = candidateWarehouses.find(
      (w) =>
        w.name.toLowerCase().includes('bắc') ||
        w.name.toLowerCase().includes('hà nội') ||
        w.location.toLowerCase().includes('hà nội')
    );
    if (northWarehouse) return northWarehouse;
  }

  // 2. Kiểm tra nếu khách hàng ở Miền Trung -> Chọn Kho Miền Trung / Đà Nẵng nếu có
  const isCentral = CENTRAL_PROVINCES.some((p) => addressClean.includes(p.toLowerCase()));
  if (isCentral) {
    const centralWarehouse = candidateWarehouses.find(
      (w) =>
        w.name.toLowerCase().includes('trung') ||
        w.name.toLowerCase().includes('đà nẵng') ||
        w.location.toLowerCase().includes('đà nẵng')
    );
    if (centralWarehouse) return centralWarehouse;
  }

  // 3. Khách ở Miền Nam hoặc mặc định -> Chọn Kho Miền Nam / TP.HCM / Kho Tổng
  const southWarehouse = candidateWarehouses.find(
    (w) =>
      w.name.toLowerCase().includes('nam') ||
      w.name.toLowerCase().includes('hồ chí minh') ||
      w.name.toLowerCase().includes('hcm') ||
      w.name.toLowerCase().includes('tổng') ||
      w.location.toLowerCase().includes('hồ chí minh')
  );

  return southWarehouse || candidateWarehouses[0];
}
