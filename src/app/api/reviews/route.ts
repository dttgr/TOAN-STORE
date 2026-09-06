import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db/drizzle';
import {
  productReviews,
  users as usersTable,
  products as productsTable,
  productImages,
  reviewMedia,
  orders as ordersTable,
  orderItems,
} from '@/lib/db/schema';
import { eq, and, sql, desc, count, inArray, isNull, avg, sum } from 'drizzle-orm';
import { checkAdminAuth, verifyAuth, requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { isSafePublicUrl, stripHtmlTags } from '@/lib/security/sanitize';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { notifyNegativeReview } from '@/lib/utils/telegram';

export const dynamic = 'force-dynamic';

const REVIEW_TITLE_MAX_LENGTH = 200;
const REVIEW_COMMENT_MAX_LENGTH = 2000;
const REVIEW_MEDIA_MAX_COUNT = 5;
const REVIEW_STATUSES = new Set(['pending', 'approved', 'rejected']);

/** Zod schema for POST /api/reviews */
const CreateReviewSchema = z.object({
  productId: z.coerce.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(REVIEW_TITLE_MAX_LENGTH).optional().default(''),
  comment: z.string().max(REVIEW_COMMENT_MAX_LENGTH).optional().default(''),
  media: z
    .array(
      z.object({
        url: z.string().url().max(2000),
        type: z.enum(['image', 'video']),
        size: z.number().finite().nonnegative().optional(),
      })
    )
    .max(REVIEW_MEDIA_MAX_COUNT)
    .optional(),
});

function isValidReviewMedia(media: unknown): boolean {
  if (media === undefined || media === null) return true;
  if (!Array.isArray(media) || media.length > REVIEW_MEDIA_MAX_COUNT) return false;

  return media.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const mediaItem = item as { url?: unknown; type?: unknown; size?: unknown };
    const validType = mediaItem.type === 'image' || mediaItem.type === 'video';
    const validSize =
      mediaItem.size === undefined ||
      (typeof mediaItem.size === 'number' &&
        Number.isFinite(mediaItem.size) &&
        mediaItem.size >= 0);
    return validType && validSize && isSafePublicUrl(mediaItem.url);
  });
}

// GET - Lấy danh sách reviews của sản phẩm
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productIdStr = searchParams.get('productId');
    const statusParam = searchParams.get('status');
    const sortParam = searchParams.get('sort') || 'newest';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const rawLimit = parseInt(searchParams.get('limit') || '10');
    const limit = Math.min(Math.max(1, rawLimit), 50);
    const offset = (page - 1) * limit;

    // Admin view
    if (statusParam && !productIdStr) {
      const admin = await checkAdminAuth();
      if (!admin) {
        return ResponseWrapper.unauthorized();
      }

      const status = (statusParam || 'pending') as any;
      if (!REVIEW_STATUSES.has(status)) {
        return ResponseWrapper.error('Trạng thái đánh giá không hợp lệ', 400);
      }

      const reviews = await db
        .select({
          id: productReviews.id,
          product_id: productReviews.productId,
          user_id: productReviews.userId,
          rating: productReviews.rating,
          title: productReviews.title,
          comment: productReviews.comment,
          status: productReviews.status,
          admin_reply: productReviews.adminReply,
          is_verified_purchase: productReviews.isVerifiedPurchase,
          helpful_count: productReviews.helpfulCount,
          created_at: productReviews.createdAt,
          user_name: sql<string>`COALESCE(TRIM(CONCAT(COALESCE(${usersTable.firstName}, ''), ' ', COALESCE(${usersTable.lastName}, ''))), ${usersTable.fullName}, 'User')`,
          user_avatar: usersTable.avatarUrl,
          product_name: productsTable.name,
          product_image: productImages.url,
        })
        .from(productReviews)
        .leftJoin(usersTable, eq(productReviews.userId, usersTable.id))
        .leftJoin(productsTable, eq(productReviews.productId, productsTable.id))
        .leftJoin(
          productImages,
          and(eq(productImages.productId, productsTable.id), eq(productImages.isMain, 1))
        )
        .where(eq(productReviews.status, status))
        .orderBy(desc(productReviews.createdAt))
        .limit(limit)
        .offset(offset);

      const [countResult] = await db
        .select({ total: count() })
        .from(productReviews)
        .where(eq(productReviews.status, status));

      const total = countResult?.total || 0;

      // Batch media query
      if (reviews.length > 0) {
        const reviewIds = reviews.map((r) => r.id);
        const allMedia = await db
          .select({
            id: reviewMedia.id,
            review_id: reviewMedia.reviewId,
            media_url: reviewMedia.mediaUrl,
            media_type: reviewMedia.mediaType,
            position: reviewMedia.position,
            file_size: reviewMedia.fileSize,
          })
          .from(reviewMedia)
          .where(inArray(reviewMedia.reviewId, reviewIds))
          .orderBy(reviewMedia.position);

        const mediaMap = new Map<number, any[]>();
        allMedia.forEach((m) => {
          if (!mediaMap.has(m.review_id!)) mediaMap.set(m.review_id!, []);
          mediaMap.get(m.review_id!)!.push(m);
        });
        reviews.forEach((r: any) => {
          r.media = mediaMap.get(r.id) || [];
        });
      }

      return ResponseWrapper.success(reviews, undefined, 200, {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      });
    }

    // Product reviews
    if (!productIdStr) {
      return ResponseWrapper.error('Thiếu productId', 400);
    }

    const productId = parseInt(productIdStr);
    if (isNaN(productId)) {
      return ResponseWrapper.error('Invalid productId', 400);
    }

    const ordersMap: { [key: string]: any } = {
      highest: desc(productReviews.rating),
      lowest: productReviews.rating,
      newest: desc(productReviews.createdAt),
    };
    const finalOrder = ordersMap[sortParam] || desc(productReviews.createdAt);

    const ratingFilter = searchParams.get('rating');
    const ratingValue = ratingFilter ? parseInt(ratingFilter) : null;

    const conditions = [
      eq(productReviews.productId, productId),
      eq(productReviews.status, 'approved'),
    ];

    if (ratingValue && ratingValue >= 1 && ratingValue <= 5) {
      conditions.push(eq(productReviews.rating, ratingValue));
    }

    const reviews = await db
      .select({
        id: productReviews.id,
        product_id: productReviews.productId,
        user_id: productReviews.userId,
        rating: productReviews.rating,
        title: productReviews.title,
        comment: productReviews.comment,
        admin_reply: productReviews.adminReply,
        created_at: productReviews.createdAt,
        is_verified_purchase: productReviews.isVerifiedPurchase,
        helpful_count: productReviews.helpfulCount,
        user_name: sql<string>`COALESCE(TRIM(CONCAT(COALESCE(${usersTable.firstName}, ''), ' ', COALESCE(${usersTable.lastName}, ''))), ${usersTable.fullName}, 'User')`,
        user_avatar: usersTable.avatarUrl,
      })
      .from(productReviews)
      .leftJoin(usersTable, eq(productReviews.userId, usersTable.id))
      .where(and(...conditions))
      .orderBy(finalOrder)
      .limit(limit)
      .offset(offset);

    // Batch media query
    if (reviews.length > 0) {
      const reviewIds = reviews.map((r) => r.id);
      const allMedia = await db
        .select({
          id: reviewMedia.id,
          review_id: reviewMedia.reviewId,
          media_url: reviewMedia.mediaUrl,
          media_type: reviewMedia.mediaType,
          position: reviewMedia.position,
          file_size: reviewMedia.fileSize,
        })
        .from(reviewMedia)
        .where(inArray(reviewMedia.reviewId, reviewIds))
        .orderBy(reviewMedia.position);

      const mediaMap = new Map<number, any[]>();
      allMedia.forEach((m) => {
        if (!mediaMap.has(m.review_id!)) mediaMap.set(m.review_id!, []);
        mediaMap.get(m.review_id!)!.push(m);
      });
      reviews.forEach((r: any) => {
        r.media = mediaMap.get(r.id) || [];
      });
    }

    const [countResult] = await db
      .select({ total: count() })
      .from(productReviews)
      .where(and(...conditions));

    const total = countResult?.total || 0;

    // Statistics
    const statsResult = await db
      .select({
        averageRating: avg(productReviews.rating),
        totalReviews: count(),
        fiveStar: sql<number>`SUM(CASE WHEN ${productReviews.rating} = 5 THEN 1 ELSE 0 END)`,
        fourStar: sql<number>`SUM(CASE WHEN ${productReviews.rating} = 4 THEN 1 ELSE 0 END)`,
        threeStar: sql<number>`SUM(CASE WHEN ${productReviews.rating} = 3 THEN 1 ELSE 0 END)`,
        twoStar: sql<number>`SUM(CASE WHEN ${productReviews.rating} = 2 THEN 1 ELSE 0 END)`,
        oneStar: sql<number>`SUM(CASE WHEN ${productReviews.rating} = 1 THEN 1 ELSE 0 END)`,
      })
      .from(productReviews)
      .where(and(eq(productReviews.productId, productId), eq(productReviews.status, 'approved')));

    const rawStats = statsResult[0] || {};
    const statistics = {
      averageRating: parseFloat(rawStats.averageRating || '0'),
      totalReviews: Number(rawStats.totalReviews || 0),
      fiveStar: Number(rawStats.fiveStar || 0),
      fourStar: Number(rawStats.fourStar || 0),
      threeStar: Number(rawStats.threeStar || 0),
      twoStar: Number(rawStats.twoStar || 0),
      oneStar: Number(rawStats.oneStar || 0),
    };

    const responseData = {
      reviews,
      statistics,
    };

    return ResponseWrapper.success(responseData, undefined, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Lỗi khi lấy reviews:', error);
    const { searchParams } = new URL(request.url);
    const isAdminReviewList = searchParams.get('status') && !searchParams.get('productId');

    if (isAdminReviewList) {
      return ResponseWrapper.serverError('Lỗi server nội bộ', error);
    }

    return ResponseWrapper.success(
      {
        reviews: [],
        statistics: {
          averageRating: 0,
          totalReviews: 0,
          fiveStar: 0,
          fourStar: 0,
          threeStar: 0,
          twoStar: 0,
          oneStar: 0,
        },
      },
      'Reviews unavailable - returning empty list',
      200,
      {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      },
      { degraded: true }
    );
  }
}

// POST - Tạo review mới
async function createReviewHandler(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = Number(session.userId);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    // [ZOD-FIX] Replace scattered manual checks with single schema validation
    const parsed = CreateReviewSchema.safeParse(body);
    if (!parsed.success) {
      return ResponseWrapper.error(
        parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', '),
        400
      );
    }
    const {
      productId: numericProductId,
      rating: numericRating,
      title,
      comment,
      media,
    } = parsed.data;
    const cleanTitle = stripHtmlTags(title);
    const cleanComment = stripHtmlTags(comment);

    // Validate media URLs via isSafePublicUrl (Zod checks format, this checks domain allowlist)
    if (media && !isValidReviewMedia(media)) {
      return ResponseWrapper.error('Media đánh giá chứa URL không được phép', 400);
    }

    // Check if user has purchased this product
    const purchaseResult = await db
      .select({ id: ordersTable.id })
      .from(ordersTable)
      .innerJoin(orderItems, eq(ordersTable.id, orderItems.orderId))
      .where(
        and(
          eq(ordersTable.userId, userId),
          eq(orderItems.productId, numericProductId),
          eq(ordersTable.status, 'delivered')
        )
      )
      .limit(1);

    const hasPurchasedAndDelivered = purchaseResult.length > 0;

    if (!hasPurchasedAndDelivered) {
      return ResponseWrapper.error(
        'Bạn chỉ có thể đánh giá sản phẩm sau khi đơn hàng đã được giao thành công',
        403
      );
    }

    const existingReview = await db
      .select({ id: productReviews.id })
      .from(productReviews)
      .where(and(eq(productReviews.userId, userId), eq(productReviews.productId, numericProductId)))
      .limit(1);

    if (existingReview.length > 0) {
      return ResponseWrapper.error('Bạn đã đánh giá sản phẩm này rồi', 400);
    }

    // Use transaction for Review + Media
    const reviewId = await db.transaction(async (tx) => {
      const [insertResult] = await tx.insert(productReviews).values({
        userId,
        productId: numericProductId,
        rating: numericRating,
        title: cleanTitle,
        comment: cleanComment,
        status: 'pending',
        isVerifiedPurchase: 1,
      });

      const rId = (insertResult as any).insertId;

      if (media && Array.isArray(media)) {
        const mediaValues = media
          .filter((m) => m.url && m.type)
          .map((m, i) => ({
            reviewId: rId,
            mediaUrl: m.url,
            mediaType: m.type,
            position: i,
            fileSize: m.size || 0,
          }));

        if (mediaValues.length > 0) {
          await tx.insert(reviewMedia).values(mediaValues);
        }
      }
      return rId;
    });

    // Notify Telegram Admin Bot if negative review (<= 3 stars)
    if (numericRating <= 3) {
      (async () => {
        try {
          const [prod] = await db
            .select({ name: productsTable.name })
            .from(productsTable)
            .where(eq(productsTable.id, numericProductId))
            .limit(1);

          await notifyNegativeReview({
            productName: prod?.name || `Sản phẩm #${numericProductId}`,
            rating: numericRating,
            customerName: session.email || `User #${userId}`,
            comment: cleanComment,
            reviewId,
          });
        } catch (err) {
          console.error('[Review API] Telegram notify error:', err);
        }
      })();
    }

    return ResponseWrapper.success({ reviewId }, 'Đánh giá của bạn đang chờ duyệt');
  } catch (error) {
    console.error('Lỗi khi tạo review:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

// PUT - Cập nhật review
async function updateReviewHandler(request: NextRequest) {
  try {
    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    const { reviewId, rating, title, comment, id, status } = body;
    const cleanTitle = stripHtmlTags(title || '');
    const cleanComment = stripHtmlTags(comment || '');

    // Admin side
    if (id && status) {
      const numericId = Number(id);
      if (!Number.isInteger(numericId) || numericId <= 0 || !REVIEW_STATUSES.has(status)) {
        return ResponseWrapper.error('Dữ liệu duyệt đánh giá không hợp lệ', 400);
      }
      const isAdmin = await requirePermission('write:reviews');
      if (!isAdmin) {
        return ResponseWrapper.forbidden('Bạn không có quyền duyệt đánh giá');
      }

      await db
        .update(productReviews)
        .set({ status: status as any, updatedAt: new Date() })
        .where(eq(productReviews.id, numericId));

      return ResponseWrapper.success(null, 'Cập nhật trạng thái thành công');
    }

    // User side
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = Number(session.userId);
    const numericReviewId = Number(reviewId);
    const numericRating = Number(rating);

    if (!Number.isInteger(numericReviewId) || numericReviewId <= 0) {
      return ResponseWrapper.error('Review không hợp lệ', 400);
    }
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return ResponseWrapper.error('Điểm đánh giá không hợp lệ', 400);
    }
    if (cleanTitle.length > REVIEW_TITLE_MAX_LENGTH) {
      return ResponseWrapper.error(
        `Tiêu đề không được vượt quá ${REVIEW_TITLE_MAX_LENGTH} ký tự`,
        400
      );
    }
    if (cleanComment.length > REVIEW_COMMENT_MAX_LENGTH) {
      return ResponseWrapper.error(
        `Nội dung đánh giá không được vượt quá ${REVIEW_COMMENT_MAX_LENGTH} ký tự`,
        400
      );
    }

    const [existing] = await db
      .select()
      .from(productReviews)
      .where(eq(productReviews.id, numericReviewId))
      .limit(1);

    if (!existing) {
      return ResponseWrapper.error('Không tìm thấy đánh giá', 404);
    }

    if (existing.userId !== userId) {
      return ResponseWrapper.error('Bạn không có quyền sửa đánh giá này', 403);
    }

    await db
      .update(productReviews)
      .set({
        rating: numericRating,
        title: cleanTitle,
        comment: cleanComment,
        status: 'pending',
        updatedAt: new Date(),
      })
      .where(eq(productReviews.id, numericReviewId));

    return ResponseWrapper.success(null, 'Đánh giá đã được cập nhật và đang chờ duyệt lại');
  } catch (error) {
    console.error('Lỗi khi cập nhật review:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

// DELETE - Xóa review
async function deleteReviewHandler(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const reviewId = searchParams.get('reviewId') || searchParams.get('id');
    const numericReviewId = Number(reviewId);

    if (!Number.isInteger(numericReviewId) || numericReviewId <= 0) {
      return ResponseWrapper.error('Thiếu reviewId', 400);
    }

    const isAdmin = await requirePermission('write:reviews').catch(() => null);
    const session = await verifyAuth();
    const userId = session ? Number(session.userId) : null;

    const [existing] = await db
      .select()
      .from(productReviews)
      .where(eq(productReviews.id, numericReviewId))
      .limit(1);

    if (!existing) {
      return ResponseWrapper.error('Không tìm thấy đánh giá', 404);
    }

    if (!isAdmin && (!userId || existing.userId !== userId)) {
      return ResponseWrapper.error('Bạn không có quyền xóa đánh giá này', 403);
    }

    // Atomic delete Review + Media
    await db.transaction(async (tx) => {
      await tx.delete(reviewMedia).where(eq(reviewMedia.reviewId, numericReviewId));
      await tx.delete(productReviews).where(eq(productReviews.id, numericReviewId));
    });

    return ResponseWrapper.success(null, 'Đánh giá đã được xóa');
  } catch (error) {
    console.error('Lỗi khi xóa review:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

export const POST = withRateLimit(createReviewHandler, {
  tag: 'review_create',
  limit: 10,
  windowMs: 60 * 60 * 1000,
});

export const PUT = withRateLimit(updateReviewHandler, {
  tag: 'review_update',
  limit: 20,
  windowMs: 60 * 60 * 1000,
});

export const DELETE = withRateLimit(deleteReviewHandler, {
  tag: 'review_delete',
  limit: 20,
  windowMs: 60 * 60 * 1000,
});
