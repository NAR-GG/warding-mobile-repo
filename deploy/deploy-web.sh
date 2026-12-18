#!/bin/sh
set -eu

: "${IMAGE:?IMAGE is required}"
export HOME="${HOME:-/root}"
ENV_FILE="${ENV_FILE:-/etc/warding/web.env}"
UPSTREAM="${UPSTREAM:-/etc/nginx/conf.d/warding-upstream.conf}"

registry="${IMAGE%%/*}"
region="$(echo "$registry" | cut -d. -f4)"
aws ecr get-login-password --region "$region" | docker login --username AWS --password-stdin "$registry"

current="$(grep -oE '[0-9]{4}' "$UPSTREAM" | head -n 1)"
if [ "$current" = "3101" ]; then
  next_port=3102
  next_name=warding-web-green
  old_name=warding-web-blue
else
  next_port=3101
  next_name=warding-web-blue
  old_name=warding-web-green
fi

docker pull "$IMAGE"
docker rm -f "$next_name" >/dev/null 2>&1 || true
docker run -d --name "$next_name" --restart unless-stopped \
  --env-file "$ENV_FILE" -p "127.0.0.1:${next_port}:3000" "$IMAGE" >/dev/null

healthy=0
i=0
while [ "$i" -lt 30 ]; do
  if curl -fsS -o /dev/null "http://127.0.0.1:${next_port}/api/health"; then
    healthy=1
    break
  fi
  i=$((i + 1))
  sleep 2
done

if [ "$healthy" != "1" ]; then
  docker logs --tail 50 "$next_name" || true
  docker rm -f "$next_name" >/dev/null 2>&1 || true
  echo "health check failed; $old_name keeps serving" >&2
  exit 1
fi

cp "$UPSTREAM" "$UPSTREAM.bak"
printf 'upstream warding_web {\n    server 127.0.0.1:%s;\n    server 127.0.0.1:%s backup;\n}\n' "$next_port" "$current" > "$UPSTREAM"
if ! nginx -t; then
  cp "$UPSTREAM.bak" "$UPSTREAM"
  docker rm -f "$next_name" >/dev/null 2>&1 || true
  echo "nginx config test failed; $old_name keeps serving" >&2
  exit 1
fi
nginx -s reload

echo "deployed $IMAGE on port $next_port; $old_name stays up as nginx backup"
