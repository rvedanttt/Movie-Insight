#!/bin/bash
set -e

echo "=== Starting Movie Recommendation Service ==="

ML_PORT=${ML_PORT:-5001}
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ML_DIR="$SCRIPT_DIR/ml"

# Start the Python ML service in background
echo "Starting Python ML service on port $ML_PORT..."
cd "$ML_DIR"
ML_PORT=$ML_PORT TMDB_API_KEY=$TMDB_API_KEY python3 app.py &
ML_PID=$!
echo "ML service started (PID: $ML_PID)"

# Return to workspace root
cd "$SCRIPT_DIR/../.."

# Build and start Node.js API server
echo "Building Node.js API server..."
export NODE_ENV=development
pnpm --filter @workspace/api-server run build

echo "Starting Node.js API server..."
node --enable-source-maps ./artifacts/api-server/dist/index.mjs &
NODE_PID=$!

# Forward signals to both processes
trap "echo 'Shutting down...'; kill $ML_PID $NODE_PID 2>/dev/null; exit" SIGTERM SIGINT

echo "=== Both services running ==="
echo "  ML Service:   http://localhost:$ML_PORT"
echo "  API Server:   http://localhost:${PORT:-8080}"

# Wait for either process to exit
wait $NODE_PID
wait $ML_PID
