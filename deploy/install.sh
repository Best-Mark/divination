#!/usr/bin/env bash
# 周易易学线上工具 · 宝塔一键安装 / 更新 / 环境预检
# 用法：cd /www/wwwroot/<域名> && bash deploy/install.sh
# 预检：bash deploy/install.sh --check
# 可选：DOMAIN=xxx API_PORT=3000 REPO_URL=https://... FORCE=1 bash deploy/install.sh
set -euo pipefail

CHECK_ONLY=0
[ "${1:-}" = "--check" ] && CHECK_ONLY=1

DOMAIN="${DOMAIN:-divination.microeco.net}"
INSTALL_DIR="${INSTALL_DIR:-/www/wwwroot/$DOMAIN}"
API_PORT="${API_PORT:-}"
REPO_URL="${REPO_URL:-}"
FORCE="${FORCE:-0}"
NGINX_VHOST="${NGINX_VHOST:-/www/server/panel/vhost/nginx/$DOMAIN.conf}"
PM2_NAME="${DIVINATION_PM2_NAME:-divination-$(printf '%s' "$DOMAIN" | tr -c 'A-Za-z0-9' '-' | sed 's/-\+/-/g;s/^-\|-$//g' | cut -c1-40)}"
MARK_START="# divination-auto-start:$DOMAIN"
MARK_END="# divination-auto-end:$DOMAIN"

log()  { printf '\033[32m[divination]\033[0m %s\n' "$*"; }
warn() { printf '\033[33m[divination]\033[0m %s\n' "$*"; }
die()  { printf '\033[31m[divination]\033[0m %s\n' "$*" >&2; exit 1; }

[ "$(uname -s)" = Linux ] || die "此脚本用于 Linux 宝塔服务器"

# ---------- 1. 环境预检与自适应 ----------
find_node() {
  local candidate major best=""
  if command -v node >/dev/null 2>&1; then
    major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
    [ "$major" -ge 18 ] && return 0
    warn "当前 PATH 中的 Node 版本过低（$(node -v)），正在查找其它已安装版本"
  fi
  for candidate in /www/server/nodejs/*/bin /www/server/nodejs/*/*/bin /root/.nvm/versions/node/*/bin /usr/local/node*/bin /usr/local/bin /opt/node*/bin /usr/bin; do
    [ -x "$candidate/node" ] || continue
    major="$("$candidate/node" -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
    if [ "$major" -ge 18 ]; then
      best="$candidate"
      break
    fi
  done
  [ -n "$best" ] || die "未找到 Node >= 18：请先在宝塔「软件商店 → Node.js 版本管理器」安装 Node 18 或 20"
  export PATH="$best:$PATH"
  log "已自动选用 Node：$(node -v)（$best）"
}
find_node
command -v npm >/dev/null || die "未检测到 npm，请安装与 Node 匹配的版本"
command -v nginx >/dev/null || die "未检测到 nginx，请先在宝塔安装 nginx"
command -v curl >/dev/null || die "未检测到 curl"

port_free() {
  node -e '
    const net = require("net");
    const s = net.createServer();
    s.once("error", () => process.exit(1));
    s.once("listening", () => { s.close(); process.exit(0); });
    s.listen(Number(process.argv[1]), "0.0.0.0");
  ' "$1" >/dev/null 2>&1
}

pm2_existing_port() {
  command -v pm2 >/dev/null 2>&1 || return 0
  pm2 jlist 2>/dev/null | PM2_NAME="$PM2_NAME" node -e '
    let raw = "";
    process.stdin.on("data", d => raw += d).on("end", () => {
      try {
        const a = JSON.parse(raw).find(x => x && x.name === process.env.PM2_NAME);
        if (a) process.stdout.write(String(a.pm2_env?.env?.PORT || ""));
      } catch {}
    });
  ' 2>/dev/null || true
}

# 端口自动避让：已有本项目的 PM2 实例优先沿用其端口，否则找空闲端口
if [ -n "$API_PORT" ]; then
  port_free "$API_PORT" || die "端口 $API_PORT 已被其它项目占用，请改用 API_PORT=<其它端口>"
else
  OWN_PORT="$(pm2_existing_port)"
  if [ -n "$OWN_PORT" ]; then
    API_PORT="$OWN_PORT"
    log "沿用本项目 PM2 实例端口：$API_PORT"
  else
    for p in $(seq 3000 3020); do
      if port_free "$p"; then API_PORT="$p"; break; fi
    done
    [ -n "$API_PORT" ] || die "3000–3020 端口均被占用，请显式指定空闲 API_PORT"
    [ "$API_PORT" = 3000 ] || warn "3000 端口已被其它项目占用，已自动避让到 $API_PORT"
  fi
fi

# 检查 nginx 站点配置中是否存在其它项目的 /api/ 反代（避免重复 location 导致 nginx 报错）
FOREIGN_API=0
if [ -f "$NGINX_VHOST" ] && grep -Eq '^[[:space:]]*location[[:space:]]+/api/[[:space:]]*\{' "$NGINX_VHOST"; then
  if awk -v s="$MARK_START" -v e="$MARK_END" '
    index($0, s) > 0 { inblk = 1; next }
    index($0, e) > 0 { inblk = 0; next }
    !inblk && /location[ \t]+\/api\// { foreign = 1 }
    END { exit(foreign ? 0 : 1) }
  ' "$NGINX_VHOST"; then FOREIGN_API=1; fi
fi

# 静态目录冲突检查：避免覆盖其它项目的 index.html
FOREIGN_INDEX=0
if [ -f "$INSTALL_DIR/index.html" ] && ! grep -qi '周易易学\|divination' "$INSTALL_DIR/index.html"; then
  FOREIGN_INDEX=1
fi

log "环境预检报告"
log "  域名：$DOMAIN"
log "  站点目录：$INSTALL_DIR"
log "  Node：$(node -v) · npm：$(npm -v)"
log "  nginx 配置：$NGINX_VHOST（$( [ -f "$NGINX_VHOST" ] && echo 已存在 || echo 待创建 )）"
log "  API 端口：$API_PORT · PM2 进程名：$PM2_NAME"
log "  其它 /api/ 冲突：$([ "$FOREIGN_API" = 1 ] && echo 有 || echo 无)"
log "  站点首页归属：$([ "$FOREIGN_INDEX" = 1 ] && echo 其它项目 || echo 本项目或空)"

if [ "$CHECK_ONLY" = 1 ]; then
  if [ "$FOREIGN_API" = 1 ]; then warn "检测到其它项目的 /api/ 反代，安装将中止以避免冲突"; fi
  if [ "$FOREIGN_INDEX" = 1 ]; then warn "检测到其它项目的 index.html，安装将中止以避免覆盖（可设 FORCE=1）"; fi
  log "预检完成，未修改任何文件"
  exit 0
fi

[ "$FOREIGN_API" = 1 ] && die "$NGINX_VHOST 已存在其它项目的 /api/ 反代；为避免破坏其它项目已中止，请手动确认后重试"
[ "$FOREIGN_INDEX" = 1 ] && [ "$FORCE" != 1 ] && die "$INSTALL_DIR/index.html 属于其它项目；确认可覆盖请加 FORCE=1"

# ---------- 2. 仓库获取 / 更新 ----------
if [ -f "$INSTALL_DIR/server/src/app.js" ]; then
  cd "$INSTALL_DIR"
  log "检测到已安装代码：$INSTALL_DIR"
elif [ -f "$(pwd)/server/src/app.js" ]; then
  INSTALL_DIR="$(pwd)"
  cd "$INSTALL_DIR"
  log "在仓库目录内安装：$INSTALL_DIR"
elif [ -n "$REPO_URL" ]; then
  mkdir -p "$INSTALL_DIR"
  cd "$INSTALL_DIR"
  log "克隆仓库：$REPO_URL"
  # 宝塔站点目录通常已有 .user.ini，不能在非空目录直接 clone，先克隆到临时目录再合并
  TMP_SRC="$(mktemp -d "$INSTALL_DIR/.divination-src.XXXXXX")"
  git clone "$REPO_URL" "$TMP_SRC"
  cp -a "$TMP_SRC"/. "$INSTALL_DIR"/
  rm -rf "$TMP_SRC"
else
  die "请先在宝塔终端 cd 到仓库目录运行，或设置 REPO_URL=<你的仓库地址>"
fi

if [ -d .git ]; then
  log "拉取仓库最新代码"
  git fetch --all --prune
  git pull --ff-only || die "git pull 失败，请检查本地改动"
fi
[ -f "$INSTALL_DIR/deploy/ecosystem.config.cjs" ] || die "仓库缺少 deploy/ecosystem.config.cjs，请确认是完整仓库"

mkdir -p "$INSTALL_DIR/data"
[ -w "$INSTALL_DIR/data" ] || die "data 目录不可写（当前运行用户：$(id -un)），请调整权限"

# ---------- 3. 构建前端（失败时回落到仓库自带 dist） ----------
log "安装前端依赖并构建"
cd "$INSTALL_DIR/h5"
BUILD_OK=1
if [ -f package-lock.json ]; then
  npm ci --no-audit --no-fund || npm install --no-audit --no-fund || BUILD_OK=0
else
  npm install --no-audit --no-fund || BUILD_OK=0
fi
if [ "$BUILD_OK" = 1 ]; then npm run build || BUILD_OK=0; fi
if [ "$BUILD_OK" != 1 ] && [ -f dist/index.html ]; then
  warn "前端构建失败，回落使用仓库自带 dist 产物"
elif [ "$BUILD_OK" != 1 ]; then
  die "前端构建失败且无可用 dist 产物，请检查 h5 依赖与网络"
fi
cp -a dist/. "$INSTALL_DIR/"
log "静态页面已部署到 $INSTALL_DIR"

# ---------- 4. PM2 常驻启动（按域名隔离进程名与端口） ----------
if ! command -v pm2 >/dev/null; then
  log "安装 PM2"
  npm install -g pm2 || die "PM2 安装失败，请手动执行 npm install -g pm2"
fi
cd "$INSTALL_DIR"
API_PORT="$API_PORT" DIVINATION_PM2_NAME="$PM2_NAME" pm2 startOrReload deploy/ecosystem.config.cjs --update-env
pm2 save >/dev/null 2>&1 || true
sleep 2
curl -fsS "http://127.0.0.1:$API_PORT/api/health" >/dev/null || die "API 未就绪，请执行 pm2 logs $PM2_NAME 查看日志"
log "API 已就绪：http://127.0.0.1:$API_PORT/api/health"

# ---------- 5. nginx 反代（幂等注入 + 备份 + 失败回滚） ----------
BAK=""
if [ -f "$NGINX_VHOST" ]; then
  BAK="$NGINX_VHOST.divination-bak.$(date +%Y%m%d%H%M%S)"
  cp -a "$NGINX_VHOST" "$BAK"
  log "已备份原站点配置：$BAK"
  log "配置站点反代：$NGINX_VHOST"
  awk -v port="$API_PORT" -v s="$MARK_START" -v e="$MARK_END" '
    index($0, s) > 0 { skip = 1; next }
    index($0, e) > 0 { skip = 0; next }
    skip { next }
    /^}/ {
      print "    " s
      print "    location /api/ {"
      print "        proxy_pass http://127.0.0.1:" port ";"
      print "        proxy_http_version 1.1;"
      print "        proxy_set_header Host $host;"
      print "        proxy_set_header X-Real-IP $remote_addr;"
      print "        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;"
      print "        proxy_set_header X-Forwarded-Proto $scheme;"
      print "        proxy_set_header X-Forwarded-Host $host;"
      print "        proxy_read_timeout 30s;"
      print "    }"
      print "    " e
    }
    { print }
  ' "$NGINX_VHOST" > "$NGINX_VHOST.tmp"
  mv "$NGINX_VHOST.tmp" "$NGINX_VHOST"
  # 仅保留最近 5 份备份
  ls -1t "$NGINX_VHOST".divination-bak.* 2>/dev/null | tail -n +6 | xargs -r rm -f
else
  log "未找到宝塔站点配置，新建：$NGINX_VHOST"
  cat > "$NGINX_VHOST" <<EOF
server {
    listen 80;
    server_name $DOMAIN;
    root $INSTALL_DIR;
    index index.html;
    location /api/ {
        proxy_pass http://127.0.0.1:$API_PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-Host \$host;
        proxy_read_timeout 30s;
    }
    $MARK_START
    $MARK_END
}
EOF
fi

if ! nginx -t; then
  warn "nginx 配置校验失败，正在回滚"
  [ -n "$BAK" ] && cp -a "$BAK" "$NGINX_VHOST"
  (nginx -s reload || systemctl reload nginx) >/dev/null 2>&1 || true
  die "nginx 配置校验失败，原配置已恢复，未影响其它站点"
fi
(nginx -s reload || systemctl reload nginx) || die "nginx 重载失败，请执行 nginx -t 排查"

# ---------- 6. GitOps 自动上线脚本与计划任务（参照 MShop，按域名隔离） ----------
DEPLOY_DIR="$INSTALL_DIR/.deploy"
mkdir -p "$DEPLOY_DIR"
if [ -f "$INSTALL_DIR/deploy/deploy-server.sh" ]; then
  tr -d '\r' < "$INSTALL_DIR/deploy/deploy-server.sh" > "$INSTALL_DIR/deploy-server.sh"
  chmod +x "$INSTALL_DIR/deploy-server.sh"
fi
[ -f "$INSTALL_DIR/deploy/project.json" ] && cp -a "$INSTALL_DIR/deploy/project.json" "$INSTALL_DIR/project.json"
printf '%s\n' "$API_PORT" > "$DEPLOY_DIR/api.port"
printf '%s\n' "$PM2_NAME" > "$DEPLOY_DIR/pm2.name"
if command -v crontab >/dev/null 2>&1; then
  CRON_MARK="# divination-auto-deploy:$DOMAIN"
  CRON_TMP="$(mktemp)"
  crontab -l 2>/dev/null | grep -Fv "$CRON_MARK" > "$CRON_TMP" || true
  printf '* * * * * cd %s && bash deploy-server.sh >/dev/null 2>&1 %s\n' "$INSTALL_DIR" "$CRON_MARK" >> "$CRON_TMP"
  crontab "$CRON_TMP" || warn "计划任务注册失败，可手动执行 bash deploy-server.sh"
  rm -f "$CRON_TMP"
  log "已注册每分钟自动上线任务（标记：$CRON_MARK）"
else
  warn "未检测到 crontab，自动上线需手动执行 bash deploy-server.sh"
fi

log "安装完成！"
log "  访问：http://$DOMAIN/"
log "  健康检查：http://$DOMAIN/api/health"
log "  首次注册用户自动成为管理员，可进入 #/admin 配置公众号与快捷登录"
log "  后续推送后约 1 分钟自动上线（后台可开关与调间隔）；日志：tail -f $DEPLOY_DIR/deploy.log"
log "  手动更新：cd $INSTALL_DIR && bash deploy/install.sh"
