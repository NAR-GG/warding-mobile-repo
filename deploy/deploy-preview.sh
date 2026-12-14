#!/bin/sh
set -eu

: "${IMAGE:?IMAGE is required}"
export HOME="${HOME:-/root}"
ENV_FILE="${ENV_FILE:-/etc/warding/web.env}"
PORT=3200
NAME=warding-web-preview

registry="${IMAGE%%/*}"
region="$(echo "$registry" | cut -d. -f4)"
aws ecr get-login-password --region "$region" | docker login --username AWS --password-stdin "$registry"

old_image="$(docker inspect -f '{{.Image}}' "$NAME" 2>/dev/null || true)"

docker pull "$IMAGE"
docker rm -f "$NAME" >/dev/null 2>&1 || true
docker run -d --name "$NAME" --restart unless-stopped \
  --env-file "$ENV_FILE" -p "127.0.0.1:${PORT}:3000" "$IMAGE" >/dev/null

healthy=0
i=0
while [ "$i" -lt 30 ]; do
  if curl -fsS -o /dev/null "http://127.0.0.1:${PORT}/api/health"; then
    healthy=1
    break
  fi
  i=$((i + 1))
  sleep 2
done

if [ "$healthy" != "1" ]; then
  docker logs --tail 50 "$NAME" || true
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  echo "preview health check failed" >&2
  exit 1
fi

if [ -n "$old_image" ]; then
  docker rmi "$old_image" >/dev/null 2>&1 || true
fi
echo "preview $IMAGE on port $PORT"
