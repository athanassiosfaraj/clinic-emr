#!/bin/sh
# Runs inside the "backup" container. Makes one backup at start-up, then one every night.
set -u
backup() {
  stamp=$(date +%Y-%m-%d_%H%M)
  echo "[backup] starting $stamp"
  if pg_dump -h db -U clinic -d clinic --no-owner --no-privileges --clean --if-exists | gzip > "/backups/db_$stamp.sql.gz.part"; then
    mv "/backups/db_$stamp.sql.gz.part" "/backups/db_$stamp.sql.gz"
  else
    echo "[backup] DATABASE BACKUP FAILED"; rm -f "/backups/db_$stamp.sql.gz.part"
  fi
  tar -czf "/backups/files_$stamp.tar.gz" -C /uploads . 2>/dev/null || echo "[backup] files backup failed"
  find /backups -name 'db_*.sql.gz' -mtime +"$KEEP_DAYS" -delete
  find /backups -name 'files_*.tar.gz' -mtime +"$KEEP_DAYS" -delete
  echo "[backup] done"
}
sleep 20
backup
while true; do
  now=$(date +%s)
  next=$(date -d "$(date +%Y-%m-%d) ${BACKUP_HOUR}:00" +%s 2>/dev/null || echo 0)
  [ "$next" -le "$now" ] && next=$((next + 86400))
  [ "$next" -eq 86400 ] && next=$((now + 86400))
  sleep $((next - now))
  backup
done
