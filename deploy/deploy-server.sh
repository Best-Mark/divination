#!/bin/bash
# ═════════════════════════════════════════════════════════════════
# 周易易学线上工具 · Git 自动上线（服务器侧，参照 MShop GitOps 口径）
# 由服务器计划任务每分钟调用一次；无更新静默退出，几乎零开销。
# 流程：fetch 显式 refspec → 有更新 →
#       git reset --hard → 依赖指纹变了先 npm ci（失败回滚）→
#       server/src 变了才 pm2 restart（纯静态免重启）→ 健康检查
# ═════════════════════════════════════════════════════════════════

# Windows 上传可能带 CRLF：先自修复再重跑
if LC_ALL=C grep -q $'\r' "$0" 2>/dev/null; then
  sed -i 's/\r$//' "$0"
  exec bash "$0" "$@"
fi

SITE_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$SITE_DIR/.deploy"
LOG="$LOG_DIR/deploy.log"
mkdir -p "$LOG_DIR" 2>/dev/null || true

log() { echo "[$(date '+%F %T')] $*" >> "$LOG"; }

# ── 互斥锁：cron 每分钟触发，防止上一轮 npm ci 未完就被并发踩踏 ──
LOCK="$LOG_DIR/deploy.lock"
exec 9>"$LOCK" 2>/dev/null || true
if command -v flock >/dev/null 2>&1; then
  if ! flock -n 9; then
    log "上一次部署仍在进行，本次跳过（并发锁生效）"
    exit 0
  fi
fi

# 补 PATH（宝塔 Node / 常规位置），按版本号新旧排序取最新一份排最前
NODE_LATEST_BIN="$(ls -d /www/server/nodejs/*/bin 2>/dev/null | sort -V | tail -1)"
for d in "$NODE_LATEST_BIN" /www/server/nodejs/bin /root/.nvm/versions/node/*/bin /usr/local/bin /usr/bin /bin; do
  [ -d "$d" ] && PATH="$d:$PATH"
done
export PATH

[ -d "$SITE_DIR/.git" ] || { log "站点尚未 git init（先跑 bash deploy/install.sh）"; exit 0; }
cd "$SITE_DIR" || exit 1

# ── 项目身份：由 install.sh 同步的 project.json / .deploy/*，缺则回落默认值 ──
read_json() { sed -n "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" "$2" 2>/dev/null | head -1; }
EXPECT_REPO="$(read_json repo "$SITE_DIR/project.json")"
BRANCH="$(read_json branch "$SITE_DIR/project.json")"
[ -n "$BRANCH" ] || BRANCH=main
PM2_NAME="$(cat "$LOG_DIR/pm2.name" 2>/dev/null | tr -d '\r\n')"
[ -n "$PM2_NAME" ] || PM2_NAME="$(read_json pm2 "$SITE_DIR/project.json")"
[ -n "$PM2_NAME" ] || PM2_NAME=divination-api
API_PORT="$(cat "$LOG_DIR/api.port" 2>/dev/null | tr -dc '0-9')"
[ -n "$API_PORT" ] || API_PORT=3000

# ── 远端归属校验：多项目共用主机时防止误拉到别的仓库（fail-open 安全阀）──
ORIGIN_URL="$(git remote get-url origin 2>/dev/null)"
case "$ORIGIN_URL" in
  *://*) TMP_PATH="${ORIGIN_URL#*://}"; TMP_PATH="${TMP_PATH#*@}"; TMP_PATH="${TMP_PATH#*/}" ;;
  *:*)   TMP_PATH="${ORIGIN_URL#*:}" ;;
  *)     TMP_PATH="$ORIGIN_URL" ;;
esac
ACTUAL_REPO="${TMP_PATH%.git}"
SLASH_CNT="$(printf '%s' "$ACTUAL_REPO" | tr -cd '/' | wc -c | tr -d ' ')"
if [ -n "$EXPECT_REPO" ] && [ -f "$LOG_DIR/SKIP_REMOTE_CHECK" ]; then
  log "⚠ 检测到 .deploy/SKIP_REMOTE_CHECK，已跳过远端归属校验（用完请删除）"
elif [ -n "$EXPECT_REPO" ] && [ "$SLASH_CNT" != "1" ]; then
  log "⚠ 无法从 origin=$ORIGIN_URL 解析 owner/repo，已跳过归属校验（放行避免误伤）"
elif [ -n "$EXPECT_REPO" ] && [ "$ACTUAL_REPO" != "$EXPECT_REPO" ]; then
  log "✖ 远端归属不符：origin=$ORIGIN_URL（解析为 $ACTUAL_REPO），本项目应为 $EXPECT_REPO → 拒绝上线"
  exit 1
fi

# ── 同步升级开关 / 检查间隔：后台「自动更新」可控，经仅本机回环端点读取 ──
# 端点不可达（server 未启动 / 旧版本 / 瞬时故障）时按默认放行：开启 + 1 分钟，fail-open
RESP="$(curl -s -m 3 "http://127.0.0.1:$API_PORT/api/system/deploy-sync" 2>/dev/null || true)"
ENABLED="$(printf '%s' "$RESP" | sed -n 's/.*"enabled"[[:space:]]*:[[:space:]]*\(true\|false\).*/\1/p' | head -1)"
INTERVAL="$(printf '%s' "$RESP" | sed -n 's/.*"intervalMinutes"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p' | head -1)"
if [ "$ENABLED" = "false" ]; then
  rm -f "$LOG_DIR/last-sync-check"
  exit 0
fi
case "$INTERVAL" in ''|*[!0-9]*) INTERVAL=1 ;; esac
[ "$INTERVAL" -lt 1 ] && INTERVAL=1
[ "$INTERVAL" -gt 1440 ] && INTERVAL=1440
if [ "$INTERVAL" -gt 1 ]; then
  NOW_TS="$(date +%s)"
  LAST_TS=0
  [ -f "$LOG_DIR/last-sync-check" ] && LAST_TS="$(cat "$LOG_DIR/last-sync-check" 2>/dev/null | tr -dc '0-9')"
  [ -n "$LAST_TS" ] || LAST_TS=0
  if [ $((NOW_TS - LAST_TS)) -lt $((INTERVAL * 60)) ]; then
    exit 0
  fi
  echo "$NOW_TS" > "$LOG_DIR/last-sync-check" 2>/dev/null || true
fi

# ── 拉取（显式 refspec 强制刷新 origin/<branch> 跟踪引用）──
if ! git fetch origin "${BRANCH}:refs/remotes/origin/${BRANCH}" -q 2>>"$LOG"; then
  log "✖ git fetch 失败（网络/凭据/密钥归属）—— 本次未上线，站点仍停在 $(git rev-parse --short HEAD 2>/dev/null)"
  echo "$(date '+%F %T')" >> "$LOG_DIR/FETCH_FAILED" 2>/dev/null || true
  FAIL_CNT="$(wc -l < "$LOG_DIR/FETCH_FAILED" 2>/dev/null || echo 0)"
  [ "$FAIL_CNT" -ge 3 ] && log "❗❗ 已连续 ${FAIL_CNT} 次拉取失败，站点正在停更，请立即介入"
  rm -f "$LOG_DIR/last-sync-check"
  exit 1
fi
rm -f "$LOG_DIR/FETCH_FAILED"

NEW="$(git rev-parse --verify "origin/$BRANCH" 2>/dev/null)" || exit 1
CUR="$(git rev-parse --verify HEAD 2>/dev/null || echo none)"
[ "$NEW" = "$CUR" ] && exit 0      # 无更新：安静退出，不刷日志

log "────────────── 检测到新版本 $(git log -1 --format=%h "$CUR" 2>/dev/null) → $(git log -1 --format=%h "$NEW") ──────────────"
CHANGED="$(git diff --name-only HEAD "origin/$BRANCH" 2>/dev/null)"
CNT=$(printf '%s\n' "$CHANGED" | grep -c . || true)
log "变更文件 $CNT 个："
printf '%s\n' "$CHANGED" | sed 's/^/    · /' | tail -n 40 >> "$LOG"

# ── 先对齐工作树（data/ 与 node_modules/ 均未跟踪，不受影响）──
if ! git reset --hard "origin/$BRANCH" >> "$LOG" 2>&1; then
  log "✖ git reset --hard 失败，请手动检查"
  exit 1
fi
git clean -fd -- h5/dist >> "$LOG" 2>&1 || log "⚠ 清理 h5/dist 残留失败"

# ── 静态产物同步：install.sh 把 h5/dist 拷到站点根目录供 nginx 直接服务，
#    cron 自动上线也必须同步，否则服务端已更新而页面一直停在旧构建 ──
if printf '%s\n' "$CHANGED" | grep -qE '^h5/(dist/|index\.html)'; then
  log "静态产物变化 → 同步 h5/dist 到站点根目录"
  rm -rf "$SITE_DIR/assets" 2>/dev/null || log "⚠ 清理旧 assets 失败"
  cp -a "$SITE_DIR/h5/dist/." "$SITE_DIR/" >> "$LOG" 2>&1 || log "✖ 静态产物同步失败"
fi

# ── 依赖指纹变化 → npm ci（先备份 node_modules，失败回滚）──
NM_DIR="$SITE_DIR/h5/node_modules"
NM_BAK="$LOG_DIR/node_modules.bak"
restore_node_modules() {
  if [ -d "$NM_BAK" ]; then
    rm -rf "$NM_DIR" 2>/dev/null
    if mv "$NM_BAK" "$NM_DIR" 2>/dev/null; then
      log "↩ 已回滚 node_modules 到部署前状态（服务可继续运行）"
    else
      log "❗ node_modules 回滚失败，请手动检查：$LOG_DIR"
    fi
  fi
}
if printf '%s\n' "$CHANGED" | grep -qE '^h5/package-lock\.json$|^server/src/'; then
  log "依赖/后端代码变化 → 执行 npm ci --omit=dev"
  rm -rf "$NM_BAK" 2>/dev/null
  [ -d "$NM_DIR" ] && { mv "$NM_DIR" "$NM_BAK" 2>/dev/null || log "⚠ node_modules 备份失败"; }
  if ( cd "$SITE_DIR/h5" && npm ci --omit=dev --no-audit --no-fund >> "$LOG" 2>&1 ); then
    log "npm ci 完成"
    rm -f "$LOG_DIR/NPM_CI_FAILED" 2>/dev/null
    [ -d "$NM_BAK" ] && ( rm -rf "$NM_BAK" & ) 2>/dev/null
  else
    restore_node_modules
    echo "$(date '+%F %T')" >> "$LOG_DIR/NPM_CI_FAILED" 2>/dev/null || true
    log "✖ npm ci 失败 —— 已回滚 node_modules 与工作树，未重启服务，站点继续跑旧版本"
    git reset --hard "$CUR" >> "$LOG" 2>&1 || log "✖ 回滚工作树失败，请手动 git reset --hard $CUR"
    exit 1
  fi
fi

# ── server/src 或依赖声明变化 → pm2 restart；纯静态 → 即时生效 ──
PM2_BIN="$(command -v pm2 2>/dev/null || ls /www/server/nodejs/*/bin/pm2 2>/dev/null | head -1)"
if printf '%s\n' "$CHANGED" | grep -qE '^server/(src/|package(-lock)?\.json)'; then
  log "server 代码/依赖变更 → pm2 restart $PM2_NAME"
  if [ -n "$PM2_BIN" ]; then
    "$PM2_BIN" restart "$PM2_NAME" >> "$LOG" 2>&1 || log "✖ pm2 restart 失败，请手动 pm2 restart $PM2_NAME"
  else
    log "⚠ 未找到 pm2，请手动重启：pm2 restart $PM2_NAME"
  fi
else
  log "仅静态文件更新，已即时生效，无需重启"
fi

# ── 健康检查（重启后轮询）──
sleep 1
HEALTH_OK=""
for i in $(seq 1 12); do
  code="$(curl -s -o /dev/null -w '%{http_code}' -m 5 "http://127.0.0.1:$API_PORT/api/health" 2>/dev/null)"
  [ "$code" = "200" ] && { HEALTH_OK=1; break; }
  sleep 2
done
if [ -n "$HEALTH_OK" ]; then
  log "✅ 上线成功，健康检查 200（当前：$(git rev-parse --short HEAD)）"
else
  log "⚠️ 健康检查未通过，请排查：pm2 logs $PM2_NAME --lines 50"
  if [ -n "$PM2_BIN" ]; then
    RT="$("$PM2_BIN" jlist 2>/dev/null | grep -o '"restart_time":[0-9]*' | head -1 | grep -o '[0-9]*$')"
    if [ -n "$RT" ] && [ "$RT" -ge 10 ] 2>/dev/null; then
      "$PM2_BIN" stop "$PM2_NAME" >> "$LOG" 2>&1
      log "❗❗ $PM2_NAME 已重启 ${RT} 次仍在崩溃，已停止进程防止拖死整机；修复后手动 pm2 restart $PM2_NAME"
    fi
  fi
fi

# ── 日志轮转：>600 行保留最近 400 行 ──
if [ "$(wc -l < "$LOG" 2>/dev/null || echo 0)" -gt 600 ]; then
  tail -n 400 "$LOG" > "$LOG.old"
  : > "$LOG"
  echo "[$(date '+%F %T')] 日志已轮转，更早历史见 deploy.log.old" >> "$LOG"
fi
exit 0
