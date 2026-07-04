import { NextRequest, NextResponse } from 'next/server';
import { getAddresses, addAddress } from '@/lib/db/mysql';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { stripHtmlTags } from '@/lib/security/sanitize';

const ADDRESS_TEXT_MAX_LENGTH = 255;
const MAX_ADDRESSES_PER_USER = 10;

function parsePositiveId(value: unknown) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function sanitizeAddressData(data: any) {
  const sanitized = { ...data };
  const stringFields = [
    'recipientName',
    'recipient_name',
    'fullName',
    'name',
    'phone',
    'addressLine',
    'address_line',
    'address',
    'city',
    'state',
    'postal_code',
    'postalCode',
    'country',
    'label',
  ];

  for (const field of stringFields) {
    if (sanitized[field] !== undefined && sanitized[field] !== null) {
      if (typeof sanitized[field] !== 'string') return null;
      sanitized[field] = stripHtmlTags(sanitized[field]);
      if (sanitized[field].length > ADDRESS_TEXT_MAX_LENGTH) return null;
    }
  }

  if (sanitized.phone && !/^[0-9+()-\s]{10,20}$/.test(sanitized.phone)) return null;
  if (sanitized.is_default !== undefined) sanitized.is_default = Boolean(sanitized.is_default);
  if (sanitized.isDefault !== undefined) sanitized.is_default = Boolean(sanitized.isDefault);

  return sanitized;
}

// GET: Fetch user addresses
/**
 * API Lấy danh sách địa chỉ giao hàng của User.
 */
export async function GET(request: Request) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = Number(session.userId);

    const addresses = await getAddresses(userId);
    return ResponseWrapper.success(addresses);
  } catch (error: any) {
    console.error('Error fetching addresses:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

// POST: Add new address
/**
 * API Thêm địa chỉ giao hàng mới.
 */
async function addAddressHandler(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = Number(session.userId);

    const body = await request.json();
    const { userId: bodyUserId, ...rawAddressData } = body;
    const addressData = sanitizeAddressData(rawAddressData);
    if (!addressData) {
      return ResponseWrapper.error('Dữ liệu địa chỉ không hợp lệ', 400);
    }

    // Validate required fields
    if (
      !addressData.recipient_name &&
      !addressData.recipientName &&
      !addressData.fullName &&
      !addressData.name
    ) {
      return ResponseWrapper.error('Thiếu tên người nhận', 400);
    }
    if (!addressData.phone) return ResponseWrapper.error('Thiếu số điện thoại', 400);
    if (!addressData.address_line && !addressData.addressLine && !addressData.address)
      return ResponseWrapper.error('Thiếu địa chỉ', 400);
    if (!addressData.city) return ResponseWrapper.error('Thiếu tỉnh/thành phố', 400);

    const currentAddresses = await getAddresses(userId);
    if (currentAddresses.length >= MAX_ADDRESSES_PER_USER) {
      return ResponseWrapper.error(
        `Bạn chỉ có thể lưu tối đa ${MAX_ADDRESSES_PER_USER} địa chỉ`,
        400
      );
    }

    const newAddressId = await addAddress(userId, addressData);
    return ResponseWrapper.success({ id: newAddressId }, 'Đã thêm địa chỉ thành công');
  } catch (error) {
    console.error('Error adding address:', error);
    return ResponseWrapper.serverError('Lỗi hệ thống khi thêm địa chỉ', error);
  }
}

// PUT: Update address or set default
/**
 * API Cập nhật địa chỉ hoặc đặt làm mặc định.
 */
async function updateAddressHandler(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = Number(session.userId);

    const body = await request.json();
    const { addressId, action, ...rawAddressData } = body;
    const parsedAddressId = parsePositiveId(addressId);
    const addressData = sanitizeAddressData(rawAddressData);

    if (!parsedAddressId || !addressData) {
      return NextResponse.json(
        { success: false, message: 'Address ID is required' },
        { status: 400 }
      );
    }

    const { updateAddress, setDefaultAddress } = await import('@/lib/db/mysql');

    if (action === 'setDefault') {
      await setDefaultAddress(parsedAddressId, userId);
      return ResponseWrapper.success(null, 'Đã đặt địa chỉ làm mặc định');
    } else {
      // Default action is update
      await updateAddress(userId, parsedAddressId, addressData);
      return ResponseWrapper.success(null, 'Cập nhật địa chỉ thành công');
    }
  } catch (error: any) {
    console.error('Error updating address:', error);
    return ResponseWrapper.serverError('Lỗi hệ thống khi cập nhật địa chỉ', error);
  }
}

// DELETE: Delete an address
/**
 * API Xóa địa chỉ giao hàng.
 * Phải xác thực đúng chủ sở hữu địa chỉ mới được phép xóa (logic ở Database layer).
 */
async function deleteAddressHandler(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = Number(session.userId);

    const { searchParams } = new URL(request.url);
    const addressId = searchParams.get('addressId');
    const parsedAddressId = parsePositiveId(addressId);

    if (!parsedAddressId) {
      return ResponseWrapper.error('Address ID is required', 400);
    }

    const { deleteAddress } = await import('@/lib/db/mysql');
    await deleteAddress(userId, parsedAddressId);

    return ResponseWrapper.success(null, 'Đã xóa địa chỉ thành công');
  } catch (error) {
    console.error('Error deleting address:', error);
    return ResponseWrapper.serverError('Lỗi hệ thống khi xóa địa chỉ', error);
  }
}

export const POST = withRateLimit(addAddressHandler, {
  tag: 'account_addresses_write',
  limit: 30,
  windowMs: 15 * 60 * 1000,
});

export const PUT = withRateLimit(updateAddressHandler, {
  tag: 'account_addresses_write',
  limit: 30,
  windowMs: 15 * 60 * 1000,
});

export const DELETE = withRateLimit(deleteAddressHandler, {
  tag: 'account_addresses_write',
  limit: 30,
  windowMs: 15 * 60 * 1000,
});
