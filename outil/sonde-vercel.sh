for u in etiquettes-auch805 etiquettes-auch805s-projects etiquettes-git-main-auch805 etiquettes-git-main-auch805s-projects auch805-etiquettes etiquettes-psi etiquettes-five; do
  echo "$u $(curl -s -m 20 "https://$u.vercel.app/api/photo?ping=1" | head -c 40) | $(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' -m 30 "https://$u.vercel.app/api/photo?code=59885")"
done > outil/sonde-vercel.txt
