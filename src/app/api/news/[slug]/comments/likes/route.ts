import { NextRequest } from 'next/server';
import { executeQuery, transaction } from '@/lib/db/mysql';
import { verifyAuth } from '@/lib/auth/auth';
import { createNotification } from '@/lib/notifications/notifications';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * API Bật/Tắt Lượt thích (Like/Unlike) cho bình luận tin tức.
 * Quy trình:
 * 1. Xác thực người dùng.
 * 2. Sử dụng Database Transaction để đảm bảo tính nhất quán giữa bảng `news_comment_likes` và `news_comments`.
 * 3. Nếu Like, tạo thông báo (Notification) cho chủ sở hữu bình luận.
 */
async function toggleCommentLikeHandler(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    const { commentId } = body;
    const { slug } = await params;
    const numericCommentId = Number(commentId);
    const userId = Number(session.userId);

    if (!Number.isInteger(numericCommentId) || numericCommentId <= 0) {
      return ResponseWrapper.error('Missing commentId', 400);
    }

    const result = await transaction(async (connection) => {
      const [comments]: any = await connection.query(
        `SELECT c.id, c.user_id, c.comment
         FROM news_comments c
         INNER JOIN news n ON n.id = c.news_id
         WHERE c.id = ? AND n.slug = ? AND c.status = 'approved'
         FOR UPDATE`,
        [numericCommentId, slug]
      );

      if (!comments.length) {
        return null;
      }

      // Check if already liked
      const [likes]: any = await connection.query(
        'SELECT id FROM news_comment_likes WHERE comment_id = ? AND user_id = ?',
        [numericCommentId, userId]
      );

      let liked = false;
      if (likes.length > 0) {
        // Unlike
        await connection.query(
          'DELETE FROM news_comment_likes WHERE comment_id = ? AND user_id = ?',
          [numericCommentId, userId]
        );
        await connection.query(
          'UPDATE news_comments SET likes_count = GREATEST(0, likes_count - 1) WHERE id = ?',
          [numericCommentId]
        );
        liked = false;
      } else {
        // Like
        await connection.query(
          'INSERT INTO news_comment_likes (comment_id, user_id) VALUES (?, ?)',
          [numericCommentId, userId]
        );
        await connection.query(
          'UPDATE news_comments SET likes_count = likes_count + 1 WHERE id = ?',
          [numericCommentId]
        );
        liked = true;
      }

      // Get updated likes count
      const [updated]: any = await connection.query(
        'SELECT likes_count FROM news_comments WHERE id = ?',
        [numericCommentId]
      );

      return { liked, likesCount: updated[0]?.likes_count || 0 };
    });

    if (!result) {
      return ResponseWrapper.notFound('Bình luận không tồn tại');
    }

    // --- NEW: Trigger Notification if it's a LIKE ---
    if (result.liked) {
      try {
        // Get the author of the comment
        const commentData = await executeQuery<any[]>(
          'SELECT user_id, comment FROM news_comments WHERE id = ?',
          [numericCommentId]
        );

        if (commentData.length > 0 && Number(commentData[0].user_id) !== userId) {
          const recipientId = Number(commentData[0].user_id);
          // Get liker name
          const liker = await executeQuery<any[]>(
            'SELECT first_name, last_name FROM users WHERE id = ?',
            [userId]
          );
          const likerName =
            liker.length > 0 ? `${liker[0].first_name} ${liker[0].last_name}` : 'Ai đó';

          await createNotification(
            recipientId,
            'social',
            'Lượt thích mới',
            `${likerName} đã thích bình luận của bạn: "${commentData[0].comment.substring(0, 50)}${commentData[0].comment.length > 50 ? '...' : ''}"`,
            `/news/${slug}`
          );
        }
      } catch (notifyErr) {
        console.error('Failed to send like notification:', notifyErr);
      }
    }

    return ResponseWrapper.success({
      liked: result.liked,
      likesCount: result.likesCount,
    });
  } catch (error) {
    console.error('Error toggling comment like:', error);
    return ResponseWrapper.serverError('Internal Server Error', error);
  }
}

export const POST = withRateLimit(toggleCommentLikeHandler, {
  tag: 'news_comment_like',
  limit: 120,
  windowMs: 15 * 60 * 1000,
});
