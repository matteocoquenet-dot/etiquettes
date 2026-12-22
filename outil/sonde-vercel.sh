for u in etiquettes-nine; do
  echo "$u $(curl -s -m 20 "https://$u.vercel.app/api/photo?ping=1" | head -c 40) | $(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' -m 30 "https://$u.vercel.app/api/photo?code=59885")"
done > outil/sonde-vercel.txt
for c in 100979 3000123 210344; do echo "$c $(curl -s -o /dev/null -w '%{http_code} %{redirect_url} %{time_total}s' -m 30 "https://etiquettes-nine.vercel.app/api/photo?code=$c")"; done >> outil/sonde-vercel.txt
curl -s -D - -o /dev/null -H 'Origin: https://matteocoquenet-dot.github.io' "https://etiquettes-nine.vercel.app/api/photo?ping=1" | grep -i access-control >> outil/sonde-vercel.txt
sleep 60; echo "page github: $(curl -s https://matteocoquenet-dot.github.io/etiquettes/ | grep -c etiquettes-nine)" >> outil/sonde-vercel.txt
