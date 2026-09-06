import { NextRequest } from 'next/server';
import { CategoryAttributesRepository } from '@/lib/db/repositories/categoryAttributes';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; attributeId: string }> }
) {
  try {
    const { attributeId } = await params;
    const attrId = parseInt(attributeId, 10);

    if (isNaN(attrId)) {
      return ResponseWrapper.error('ID thuộc tính không hợp lệ', 400);
    }

    const body = await req.json();
    const { name, type, isFilterable, isRequired, options } = body;

    await CategoryAttributesRepository.updateAttribute(attrId, {
      name,
      type,
      isFilterable,
      isRequired,
      options,
    });

    return ResponseWrapper.success(null, 'Cập nhật thuộc tính trong CSDL thành công');
  } catch (error) {
    console.error('[CATEGORY_ATTRIBUTE_PUT] Error:', error);
    return ResponseWrapper.serverError('Lỗi khi cập nhật thuộc tính', error);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; attributeId: string }> }
) {
  try {
    const { attributeId } = await params;
    const attrId = parseInt(attributeId, 10);

    if (isNaN(attrId)) {
      return ResponseWrapper.error('ID thuộc tính không hợp lệ', 400);
    }

    await CategoryAttributesRepository.deleteAttribute(attrId);
    return ResponseWrapper.success(null, 'Xóa thuộc tính khỏi CSDL thành công');
  } catch (error) {
    console.error('[CATEGORY_ATTRIBUTE_DELETE] Error:', error);
    return ResponseWrapper.serverError('Lỗi khi xóa thuộc tính', error);
  }
}
