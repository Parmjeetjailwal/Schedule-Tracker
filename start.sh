#!/usr/bin/env bash
#
# OpsDay bootstrap: verify tools, prepare the database, launch.
#
set -Eeuo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

REQUIRED_NODE_MAJOR=20
NVM_VERSION="v0.40.1"
DB_FILE="prisma/dev.db"
PORT="${PORT:-3000}"

COMMAND="start"
FRESH=0
NO_START=0
BUILD=0
E2E_DEPS=0
AUTO_YES=0
FORCE=0
FOREGROUND=0

LOG_DIR=".logs"
LOG_FILE="${LOG_DIR}/dev.log"

# ---------------------------------------------------------------- output ----

if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  BOLD=$'\033[1m'; DIM=$'\033[2m'; RED=$'\033[31m'; GREEN=$'\033[32m'
  YELLOW=$'\033[33m'; CYAN=$'\033[36m'; RESET=$'\033[0m'
else
  BOLD=""; DIM=""; RED=""; GREEN=""; YELLOW=""; CYAN=""; RESET=""
fi

step()  { printf '\n%s==>%s %s%s%s\n' "$CYAN" "$RESET" "$BOLD" "$1" "$RESET"; }
ok()    { printf '  %s✓%s %s\n' "$GREEN" "$RESET" "$1"; }
info()  { printf '  %s·%s %s\n' "$DIM" "$RESET" "$1"; }
warn()  { printf '  %s!%s %s\n' "$YELLOW" "$RESET" "$1"; }
fail()  { printf '\n%serror:%s %s\n' "$RED" "$RESET" "$1" >&2; exit 1; }

trap 'fail "setup failed on line $LINENO"' ERR

confirm() {
  # Non-interactive shells proceed automatically; this script exists to install.
  [ "$AUTO_YES" -eq 1 ] && return 0
  [ ! -t 0 ] && return 0
  printf '  %s?%s %s [Y/n] ' "$YELLOW" "$RESET" "$1"
  read -r reply
  case "$reply" in [nN]*) return 1 ;; *) return 0 ;; esac
}

has() { command -v "$1" >/dev/null 2>&1; }

port_in_use() {
  local port="$1"
  if has ss; then
    ss -ltn 2>/dev/null | grep -q ":${port} "
  elif has lsof; then
    lsof -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1
  else
    return 1
  fi
}

pids_on_port() {
  local pids=""

  # lsof is silent for some sockets under WSL, so fall through to ss/fuser.
  if has lsof; then
    pids="$(lsof -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)"
  fi
  if [ -z "$pids" ] && has ss; then
    pids="$(ss -ltnp 2>/dev/null | grep ":${PORT} " \
      | grep -o 'pid=[0-9]*' | cut -d= -f2 || true)"
  fi
  if [ -z "$pids" ] && has fuser; then
    pids="$(fuser "${PORT}/tcp" 2>/dev/null || true)"
  fi

  printf '%s\n' $pids | grep -E '^[0-9]+$' | sort -u || true
}

# Only ever stop this project's Next.js servers, never an unrelated process.
is_next_process() {
  local cmd
  cmd="$(ps -p "$1" -o args= 2>/dev/null || true)"
  case "$cmd" in
    *next-server*|*"next start"*|*"next dev"*|*next/dist/bin/next*) return 0 ;;
  esac
  return 1
}

stop_server() {
  step "Stopping the server on port ${PORT}"

  local pids stopped=0
  pids="$(pids_on_port)"

  if [ -z "$pids" ]; then
    if port_in_use "$PORT"; then
      warn "port ${PORT} is in use but the owning process could not be identified"
      info "try: pkill -f next-server    or use PORT=3001"
      return 1
    fi
    ok "nothing is running on port ${PORT}"
    return 0
  fi

  for pid in $pids; do
    if ! is_next_process "$pid"; then
      warn "port ${PORT} is held by pid ${pid}, which is not a Next.js server"
      info "$(ps -p "$pid" -o args= 2>/dev/null | cut -c1-70)"
      info "leaving it alone; stop it yourself or use PORT=3001"
      continue
    fi

    kill "$pid" 2>/dev/null || true
    for _ in 1 2 3 4 5 6 7 8 9 10; do
      kill -0 "$pid" 2>/dev/null || break
      sleep 0.3
    done
    if kill -0 "$pid" 2>/dev/null; then
      kill -9 "$pid" 2>/dev/null || true
    fi
    ok "stopped pid ${pid}"
    stopped=1
  done

  [ "$stopped" -eq 1 ] || return 0
}

# A server holding the old .next while a build replaces it corrupts the output,
# so refuse to continue while the port is taken.
ensure_port_free() {
  step "Checking port ${PORT}"

  if ! port_in_use "$PORT"; then
    ok "port ${PORT} is free"
    return 0
  fi

  if [ "$FORCE" -eq 1 ]; then
    warn "port ${PORT} is in use, stopping it because --force was given"
    stop_server
    return 0
  fi

  printf '\n%serror:%s port %s is already in use.\n\n' "$RED" "$RESET" "$PORT" >&2
  printf '  Restart it:            ./start.sh restart\n' >&2
  printf '  Just stop it:          ./start.sh stop\n' >&2
  printf '  Start anyway:          ./start.sh --force\n' >&2
  printf '  Use another port:      PORT=3001 ./start.sh\n\n' >&2
  exit 1
}

# Keeps routine output quiet, but shows everything when a command fails.
run_quiet() {
  local log status
  log="$(mktemp)"
  set +e
  "$@" >"$log" 2>&1
  status=$?
  set -e
  if [ $status -ne 0 ]; then
    cat "$log" >&2
  fi
  rm -f "$log"
  return $status
}

usage() {
  cat <<'TXT'
OpsDay — CloudOps schedule tracker

Usage: ./start.sh [command] [options]

Commands:
  start          Verify tools, prepare the database, run the app (default)
  stop           Stop the server running on the port
  restart        Stop the server, then start again
  status         Show what is running on the port
  logs           Follow the server log

Options:
  --fresh        Reset the database and reseed (destructive, asks first)
  --build        Production build, then serve
  --no-start     Prepare everything but do not launch
  --foreground   Run in this terminal instead of the background
  --force        If the port is busy, stop that server and continue
  --e2e-deps     Also install Playwright browsers and system libraries
  -y, --yes      Never prompt
  -h, --help     Show this help

Environment:
  PORT           Port to use (default 3000)

The server runs in the background by default and keeps running after this
script exits. Use "./start.sh logs" to watch output and "./start.sh stop"
to shut it down.

Examples:
  ./start.sh                 first run: install, migrate, seed, start
  ./start.sh restart         pick up changes after editing code
  ./start.sh logs            follow the server output
  ./start.sh --foreground    run attached, Ctrl+C to stop
  PORT=3001 ./start.sh       run alongside another server
TXT
  exit 0
}

show_status() {
  step "Port ${PORT}"
  local pids
  pids="$(pids_on_port)"

  if [ -z "$pids" ]; then
    if port_in_use "$PORT"; then
      warn "port ${PORT} is in use by an unidentified process"
      return 0
    fi
    ok "nothing is running on port ${PORT}"
    return 0
  fi

  for pid in $pids; do
    info "pid ${pid}: $(ps -p "$pid" -o args= 2>/dev/null | cut -c1-70)"
  done
  ok "http://localhost:${PORT}"
}

# ------------------------------------------------------------------ args ----

case "${1:-}" in
  start|stop|restart|status|logs) COMMAND="$1"; shift ;;
esac

while [ $# -gt 0 ]; do
  case "$1" in
    --fresh)      FRESH=1 ;;
    --no-start)   NO_START=1 ;;
    --build)      BUILD=1 ;;
    --force)      FORCE=1 ;;
    --foreground|-f) FOREGROUND=1 ;;
    --e2e-deps)   E2E_DEPS=1 ;;
    -y|--yes)     AUTO_YES=1 ;;
    -h|--help)    usage ;;
    *) fail "unknown option: $1 (try --help)" ;;
  esac
  shift
done

# ------------------------------------------------------------------ node ----

load_nvm() {
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  # shellcheck disable=SC1091
  [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
}

install_node() {
  if ! has curl && ! has wget; then
    fail "curl or wget is required to install Node.js. Install one, or install Node ${REQUIRED_NODE_MAJOR}+ manually."
  fi

  load_nvm
  if ! has nvm; then
    confirm "Install nvm ${NVM_VERSION} into \$HOME/.nvm?" \
      || fail "Node.js ${REQUIRED_NODE_MAJOR}+ is required. Install it and re-run."
    info "downloading nvm ${NVM_VERSION}"
    if has curl; then
      curl -fsSL "https://raw.githubusercontent.com/nvm-sh/nvm/${NVM_VERSION}/install.sh" | bash
    else
      wget -qO- "https://raw.githubusercontent.com/nvm-sh/nvm/${NVM_VERSION}/install.sh" | bash
    fi
    load_nvm
  fi

  has nvm || fail "nvm installed but could not be loaded. Open a new shell and re-run."

  info "installing the latest Node.js LTS"
  nvm install --lts >/dev/null
  nvm use --lts >/dev/null
  ok "Node.js $(node -v) ready"
}

ensure_node() {
  step "Checking Node.js"
  load_nvm

  if has node; then
    local major
    major="$(node -v | sed 's/^v//' | cut -d. -f1)"
    if [ "$major" -ge "$REQUIRED_NODE_MAJOR" ]; then
      ok "Node.js $(node -v)"
      return
    fi
    warn "Node.js $(node -v) is older than the required v${REQUIRED_NODE_MAJOR}"
  else
    warn "Node.js is not installed"
  fi

  install_node
}

# ------------------------------------------------------------------ pnpm ----

ensure_pnpm() {
  step "Checking pnpm"

  if has pnpm; then
    ok "pnpm $(pnpm -v)"
    return
  fi

  warn "pnpm is not installed"

  if has corepack; then
    info "enabling pnpm through corepack"
    corepack enable pnpm >/dev/null 2>&1 || true
    corepack prepare pnpm@latest --activate >/dev/null 2>&1 || true
  fi

  if ! has pnpm; then
    info "falling back to npm install -g pnpm"
    npm install -g pnpm >/dev/null 2>&1 || true
  fi

  has pnpm || fail "could not install pnpm. Install it manually: https://pnpm.io/installation"
  ok "pnpm $(pnpm -v)"
}

# -------------------------------------------------------------- project -----

install_dependencies() {
  step "Installing dependencies"
  run_quiet pnpm install || fail "pnpm install failed"
  ok "dependencies installed"
}

ensure_env() {
  step "Checking environment"

  if [ -f .env ]; then
    ok ".env present"
  elif [ -f .env.example ]; then
    cp .env.example .env
    ok ".env created from .env.example"
  else
    printf 'DATABASE_URL="file:./dev.db"\n' > .env
    ok ".env created with default DATABASE_URL"
  fi
}

setup_database() {
  step "Preparing the database"

  local db_existed=0
  [ -f "$DB_FILE" ] && db_existed=1

  pnpm exec prisma generate >/dev/null 2>&1 || fail "prisma generate failed"
  ok "Prisma client generated"

  if [ "$FRESH" -eq 1 ]; then
    if [ "$db_existed" -eq 1 ]; then
      warn "--fresh deletes every task, time block, and log in ${DB_FILE}"
      confirm "Reset the database now?" || fail "aborted by user"
    fi
    run_quiet pnpm exec prisma migrate reset --force || fail "database reset failed"
    ok "database reset, migrated, and seeded"
    return
  fi

  run_quiet pnpm exec prisma migrate deploy || fail "migrations failed"
  ok "migrations applied"

  # Only seed a database this script just created, so existing data is safe.
  if [ "$db_existed" -eq 0 ]; then
    info "new database detected, loading demo data"
    run_quiet pnpm run db:seed || fail "seeding failed"
    ok "demo data seeded"
  else
    info "existing database kept as-is (use --fresh to reseed)"
  fi
}

install_e2e_deps() {
  step "Installing Playwright browsers"

  pnpm exec playwright install chromium >/dev/null 2>&1 || \
    warn "could not download Chromium"
  ok "Chromium downloaded"

  if [ "$E2E_DEPS" -eq 0 ]; then
    return
  fi

  if [ "$(id -u)" -eq 0 ]; then
    pnpm exec playwright install-deps chromium
    ok "system libraries installed"
  elif has sudo; then
    warn "installing browser system libraries needs administrator rights"
    confirm "Run 'sudo pnpm exec playwright install-deps chromium'?" || return 0
    sudo "$(command -v pnpm)" exec playwright install-deps chromium
    ok "system libraries installed"
  else
    warn "sudo not available; install these manually:"
    info "apt-get install -y libnss3 libnspr4 libasound2t64"
  fi
}

# ----------------------------------------------------------------- start ----

http_responds() {
  if has curl; then
    curl -s -o /dev/null --max-time 3 "http://127.0.0.1:${PORT}/today" 2>/dev/null
  else
    port_in_use "$PORT"
  fi
}

wait_for_server() {
  local pid="$1" waited=0
  while [ "$waited" -lt 180 ]; do
    if ! kill -0 "$pid" 2>/dev/null; then
      return 1
    fi
    if http_responds; then
      return 0
    fi
    sleep 0.5
    waited=$((waited + 1))
  done
  return 1
}

# Runs the server detached so it survives this script exiting.
launch_detached() {
  local label="$1"
  shift

  mkdir -p "$LOG_DIR"
  : > "$LOG_FILE"

  nohup "$@" >>"$LOG_FILE" 2>&1 &
  local pid=$!
  disown "$pid" 2>/dev/null || true

  info "warming up (first compile can take a moment)"

  if ! wait_for_server "$pid"; then
    printf '\n%serror:%s the server did not start.\n\n' "$RED" "$RESET" >&2
    tail -n 25 "$LOG_FILE" >&2
    exit 1
  fi

  ok "${label} running on http://localhost:${PORT}"
  info "logs:    ./start.sh logs"
  info "stop:    ./start.sh stop"
}

start_app() {
  if [ "$NO_START" -eq 1 ]; then
    step "Ready"
    ok "setup complete"
    info "start it with: ./start.sh"
    return
  fi

  if [ "$BUILD" -eq 1 ]; then
    step "Building for production"
    # Always build into a clean directory; mixing outputs breaks chunk loading.
    rm -rf .next
    pnpm run build

    step "Starting the production server"
    if [ "$FOREGROUND" -eq 1 ]; then
      info "press Ctrl+C to stop"
      exec pnpm exec next start --port "$PORT"
    fi
    launch_detached "Production server" pnpm exec next start --port "$PORT"
    return
  fi

  step "Starting the development server"

  if [ "$FOREGROUND" -eq 1 ]; then
    info "OpsDay will be available at http://localhost:${PORT}"
    info "press Ctrl+C to stop"
    exec pnpm exec next dev --port "$PORT"
  fi

  launch_detached "OpsDay" pnpm exec next dev --port "$PORT"
}

follow_logs() {
  if [ ! -f "$LOG_FILE" ]; then
    fail "no log file yet at ${LOG_FILE}. Start the app first."
  fi
  info "following ${LOG_FILE} — press Ctrl+C to stop watching"
  exec tail -n 40 -f "$LOG_FILE"
}

# ------------------------------------------------------------------ main ----

printf '%s\n' "${BOLD}OpsDay — CloudOps schedule tracker${RESET}"

case "$COMMAND" in
  stop)
    stop_server
    exit 0
    ;;
  status)
    show_status
    exit 0
    ;;
  logs)
    follow_logs
    ;;
  restart)
    stop_server
    ;;
esac

printf '%s\n' "${DIM}bootstrap: verify tools, prepare the database, launch${RESET}"

ensure_node
ensure_pnpm
[ "$NO_START" -eq 0 ] && ensure_port_free
install_dependencies
ensure_env
setup_database
[ "$E2E_DEPS" -eq 1 ] && install_e2e_deps
start_app
