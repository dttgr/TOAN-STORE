import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { users, orders } from '@/lib/db/schema';
import { eq, sql, desc } from 'drizzle-orm';
import { analyzeCustomerSegments } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';

async function customerAnalysisHandler(request: NextRequest) {
  try {
    // 1. Phân quyền: Cần quyền xem thông tin người dùng read:users
    const admin = await requirePermission('read:users');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền phân tích khách hàng');
    }

    // 2. Truy vấn danh sách 40 khách hàng tích cực nhất để AI phân tích
    const customersList = await db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        totalOrders: sql<number>`CAST(COALESCE(COUNT(DISTINCT ${orders.id}), 0) AS SIGNED)`.as(
          'totalOrders'
        ),
        totalSpent:
          sql<number>`CAST(COALESCE(SUM(CASE WHEN ${orders.status} IN ('delivered', 'confirmed', 'processing', 'shipped', 'payment_received') THEN ${orders.total} ELSE 0 END), 0) AS DOUBLE)`.as(
            'totalSpent'
          ),
        daysSinceLastOrder:
          sql<number>`CAST(COALESCE(DATEDIFF(NOW(), MAX(${orders.placedAt})), 999) AS SIGNED)`.as(
            'daysSinceLastOrder'
          ),
      })
      .from(users)
      .leftJoin(orders, eq(users.id, orders.userId))
      .groupBy(users.id)
      .orderBy(desc(sql`totalSpent`))
      .limit(40);

    if (customersList.length === 0) {
      return ResponseWrapper.success([]);
    }

    // 3. Gọi AI Gemini phân tích phân khúc và rủi ro churn
    const analysis = await analyzeCustomerSegments(customersList as any);

    // Gom thông tin phân tích AI với thông tin cơ bản khách hàng để trả về cho UI
    const result = customersList
      .map((c) => {
        const segmentData = analysis.find((a) => a.customerId === c.id);
        return {
          ...c,
          segment: segmentData?.segment || 'Regular',
          churnProbability: segmentData?.churnProbability || 30,
          marketingAction: segmentData?.marketingAction || 'Gửi thông báo sản phẩm mới.',
        };
      })
      .sort((a, b) => b.totalSpent - a.totalSpent);

    return ResponseWrapper.success(result);
  } catch (error: any) {
    console.error('[API_ADMIN_AI_CUSTOMER_ANALYSIS] Error:', error);
    return ResponseWrapper.serverError(
      'Không thể kết nối với AI phân tích khách hàng. Vui lòng thử lại sau.'
    );
  }
}

// Rate limit: Tối đa 20 yêu cầu mỗi giờ
export const GET = withRateLimit(customerAnalysisHandler, {
  tag: 'admin_ai_customer_analysis',
  limit: 20,
  windowMs: 60 * 60 * 1000,
});
