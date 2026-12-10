#!/bin/bash
set -e

ENV=$1
TAG=$2

THEME_NAME="Rosenwald-Fund-Collection"
DATE=$(date +"%Y%m%d_%H%M%S")
S3_BUCKET="rw.rosenwald-ci-cd-logs-backups"

# === [ Updated folder structure for logs and backups ] ===
# LOG_DIR is static (shared across all deployments) — must be created per instance
LOG_DIR="/backup/logs/themes"
# BACKUP_DIR is dynamic (changes with each deployment tag)
BACKUP_DIR="/backup/Rosenwald/themes/${THEME_NAME}_${TAG}"
DEST_PATH="/var/www/html/omeka-s/themes/$THEME_NAME"
SRC_PATH="${3:-/tmp/deployed-theme}"  # the unpacked release; the SSM command passes its own temp folder

# Create backup and log folder if they don't exist
mkdir -p "$LOG_DIR" "$BACKUP_DIR"
LOG_FILE="$LOG_DIR/theme_deploy_${THEME_NAME}_${TAG}.log"

echo "[INFO] Deploying theme: $THEME_NAME - $TAG" | tee "$LOG_FILE"

# Backup existing theme
if [ -d "$DEST_PATH" ]; then
  echo "[INFO] Backing up existing theme..." | tee -a "$LOG_FILE"
  cp -r "$DEST_PATH" "$BACKUP_DIR/${THEME_NAME}_preupdate"
fi

# Deploy new theme files
mkdir -p "$DEST_PATH"
rsync -av "$SRC_PATH/" "$DEST_PATH/" >> "$LOG_FILE"

# Post Deployment Validations
echo "[STEP] Validating theme structure..." | tee -a "$LOG_FILE"

[ ! -f "$DEST_PATH/config/theme.ini" ] && echo "[ERROR] theme.ini missing" | tee -a "$LOG_FILE" && FAIL=1
[ ! -d "$DEST_PATH/view" ] && echo "[ERROR] view/ missing" | tee -a "$LOG_FILE" && FAIL=1
find "$DEST_PATH/view" -name "*.phtml" | grep . || { echo "[ERROR] No .phtml templates found" | tee -a "$LOG_FILE"; FAIL=1; }
[ ! -f "$DEST_PATH/asset/css/style.css" ] && echo "[WARN] style.css missing" | tee -a "$LOG_FILE"

echo "[STEP] Scanning Apache logs for errors..." | tee -a "$LOG_FILE"
tail -n 200 /var/log/apache2/error.log | grep -i "fatal" >> "$LOG_FILE" || echo "[INFO] No fatal errors in logs" | tee -a "$LOG_FILE"

# Rollback if failed
if [ "$FAIL" == "1" ]; then
  echo "[ROLLBACK] Deployment failed due to validation errors." | tee -a "$LOG_FILE"
  echo "[ROLLBACK] Restoring previous theme from backup..." | tee -a "$LOG_FILE"
  rm -rf "$DEST_PATH"
  cp -r "$BACKUP_DIR/${THEME_NAME}_preupdate" "$DEST_PATH"
  aws s3 cp "$LOG_FILE" "s3://${S3_BUCKET}/${ENV}/logs/themes/${THEME_NAME}_${TAG}_FAILED.log"
  aws s3 cp --recursive "$BACKUP_DIR/" "s3://${S3_BUCKET}/${ENV}/backups/themes/${THEME_NAME}_${TAG}/"
  echo "[INFO] Check logs in S3: s3://${S3_BUCKET}/${ENV}/logs/${THEME_NAME}_${TAG}_FAILED.log" | tee -a "$LOG_FILE"
  echo "ROLLBACK_INITIATED"
  exit 1
fi

# Cleanup + Uploads
# The SSM command removes its own temp folder when it ends. Old-style runs used fixed paths:
if [ "$SRC_PATH" = "/tmp/deployed-theme" ]; then rm -rf /tmp/theme-artifact.zip /tmp/deployed-theme; fi
aws s3 cp "$LOG_FILE" "s3://${S3_BUCKET}/${ENV}/logs/themes/${THEME_NAME}_deploy_${TAG}.log"
aws s3 cp --recursive "$BACKUP_DIR/" "s3://${S3_BUCKET}/${ENV}/backups/themes/${THEME_NAME}_${TAG}/"

# Clean up local backups and logs for dev environment
if [[ "$ENV" == "dev" ]]; then
  echo "[INFO] Cleaning up local backup and logs for $ENV environment" | tee -a "$LOG_FILE"
  rm -rf "$BACKUP_DIR"
  rm -f "$LOG_FILE"
fi

echo "[COMPLETE] Theme deployment successful" | tee -a "$LOG_FILE"
echo "DEPLOYMENT_SUCCESS"
