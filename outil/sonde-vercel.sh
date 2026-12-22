for u in etiquettes etiquettes-matteocoquenet-dot etiquettes-matteocoquenet-dots-projects etiquettes-git-main-matteocoquenet-dots-projects etiquettes-one etiquettes-two etiquettes-three etiquettes-drive; do
  echo "$u $(curl -s -m 20 "https://$u.vercel.app/api/photo?ping=1" | head -c 40) | $(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' -m 30 "https://$u.vercel.app/api/photo?code=59885")"
done > outil/sonde-vercel.txt
