#!/bin/sh
# ================================================================
# TOAN STORE — Automated MySQL Backup Script
# ================================================================
# Cách sử dụng:
#   1. Đặt script này vào server production
#   2. Cấu hình cron job: 0 2 * * * /path/to/backup-mysql.sh
#      (Chạy lúc 2h sáng mỗi ngày)
#   3. (Tùy chọn) Cấu hình AWS CLI để đẩy backup lên S3
# ================================================================

set -e

# === Configuration ===
BACKUP_DIR="/backups/mysql"
RETENTION_DAYS=14
DATE=$(date +%Y-%m-%d_%H-%M-%S)
BACKUP_FILE="${BACKUP_DIR}/toan_store_${DATE}.sql.gz"

# Database credentials (từ biến môi trường hoặc docker-compose)
DB_HOST="${DB_HOST:-db}"
DB_USER="${DB_USER:-root}"
DB_PASSWORD="${DB_PASSWORD:-}"
DB_NAME="${DB_NAME:-toan_store}"

if [ -z "$DB_PASSWORD" ]; then
  echo "[$(date)] ❌ DB_PASSWORD is required for backup." >&2
  exit 1
fi

# === Create backup directory ===
mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting MySQL backup..."

# === Dump database (compressed) ===
# Sử dụng --single-transaction để không lock tables khi backup
# Sử dụng --routines --triggers để backup stored procedures và triggers
export MYSQL_PWD="$DB_PASSWORD"
mysqldump \
  -h "$DB_HOST" \
  -u "$DB_USER" \
  --single-transaction \
  --routines \
  --triggers \
  --add-drop-table \
  "$DB_NAME" | gzip > "$BACKUP_FILE"
unset MYSQL_PWD

# === Verify backup ===
if [ -f "$BACKUP_FILE" ] && [ -s "$BACKUP_FILE" ]; then
  SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
  echo "[$(date)] ✅ Backup thành công: $BACKUP_FILE ($SIZE)"
else
  echo "[$(date)] ❌ Backup THẤT BẠI!"
  exit 1
fi

# === Xóa backup cũ hơn RETENTION_DAYS ngày ===
echo "[$(date)] Dọn dẹp backup cũ hơn ${RETENTION_DAYS} ngày..."
find "$BACKUP_DIR" -name "toan_store_*.sql.gz" -mtime +$RETENTION_DAYS -delete
echo "[$(date)] Dọn dẹp hoàn tất."

# === (Tùy chọn) Upload lên S3 ===
# Bỏ comment đoạn dưới nếu đã cài AWS CLI và cấu hình credentials
# S3_BUCKET="s3://your-bucket-name/backups/mysql"
# echo "[$(date)] Uploading to S3..."
# aws s3 cp "$BACKUP_FILE" "$S3_BUCKET/"
# echo "[$(date)] ✅ Upload S3 hoàn tất."

echo "[$(date)] Backup process completed."
