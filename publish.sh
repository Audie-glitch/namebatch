#!/bin/sh
set -eu
cd /workspace/builds/namebatch
echo "=== NameBatch publish (shop untouched, no second repos, leave 5173) ==="
rm -rf .vercel
if [ -d .git ] && git remote get-url origin 2>/dev/null | grep -Eq 'tablepick|moodshuffle|scrapboard|kinkeep|namehunt'; then
  echo 'ERROR: origin points at another product' >&2
  rm -rf .git
fi
grep -q dist-pages .gitignore || printf '\ndist-pages\ntokens\n.wrangler\n.vercel\n' >> .gitignore
./node_modules/.bin/vite build
if rg -q 'clear-v' dist; then
  echo 'ERROR: clear-v in dist' >&2
  exit 1
fi
cp -f public/favicon.svg dist/favicon.svg
test -f public/apple-touch-icon.png && cp -f public/apple-touch-icon.png dist/apple-touch-icon.png || true
python3 -c 'from pathlib import Path; Path("wrangler.jsonc").write_text("{\n  \"name\": \"namebatch\",\n  \"account_id\": \"c9ecd43e5e7edfb300f05096b7966e06\",\n  \"compatibility_date\": \"2026-08-26\",\n  \"workers_dev\": true,\n  \"assets\": { \"directory\": \"./dist\", \"not_found_handling\": \"single-page-application\" },\n  \"routes\": [{ \"pattern\": \"name.premiumrewards.vip/*\", \"zone_name\": \"premiumrewards.vip\" }]\n}\n")'
EMAIL=$(sed -n '1p' /home/box/cf.global.token)
KEY=$(sed -n '2p' /home/box/cf.global.token)
export CLOUDFLARE_EMAIL="$EMAIL"
export CLOUDFLARE_API_KEY="$KEY"
export CLOUDFLARE_ACCOUNT_ID=c9ecd43e5e7edfb300f05096b7966e06
npx --yes wrangler@3.114.15 deploy
echo "=== worker hosts ==="
curl -sS -o /dev/null -w 'worker %{http_code}\n' --max-time 12 -A 'MoneyMaker/1.0' https://namebatch.audiemedhurstcre.workers.dev/
curl -sS -o /dev/null -w 'wfav %{http_code} %{size_download}\n' --max-time 12 -A 'MoneyMaker/1.0' https://namebatch.audiemedhurstcre.workers.dev/favicon.svg
curl -sS -4 --resolve name.premiumrewards.vip:443:104.21.18.200 -o /dev/null -w 'host %{http_code}\n' --max-time 12 -A 'MoneyMaker/1.0' https://name.premiumrewards.vip/
curl -sS -o /dev/null -w 'api %{http_code}\n' --max-time 10 -A 'MoneyMaker/1.0' https://api.premiumrewards.vip/fx
curl -sS -o /dev/null -w 'tablepick %{http_code}\n' --max-time 10 -A 'MoneyMaker/1.0' https://tablepick.audiemedhurstcre.workers.dev/
echo "=== GitHub Pages ==="
./node_modules/.bin/vite build --base /namebatch/ --outDir dist-pages
cp -f public/favicon.svg dist-pages/favicon.svg
test -f public/apple-touch-icon.png && cp -f public/apple-touch-icon.png dist-pages/apple-touch-icon.png || true
grep -E 'namebatch/assets|/assets' dist/index.html dist-pages/index.html
wc -c public/favicon.svg dist/favicon.svg dist-pages/favicon.svg
git init -b main
git -c user.name='Audie-glitch' -c user.email='Audie-glitch@users.noreply.github.com' add .
git -c user.name='Audie-glitch' -c user.email='Audie-glitch@users.noreply.github.com' commit -m "Initial public source for NameBatch."
export GH_TOKEN="$(sed -n '2p' /home/box/gh)"
gh api repos/Audie-glitch/namebatch --jq .html_url 2>/dev/null || gh repo create Audie-glitch/namebatch --public --source=. --remote=origin --description "NameBatch"
git remote remove origin 2>/dev/null || true
git remote add origin https://github.com/Audie-glitch/namebatch.git
if git remote get-url origin | grep -Eq 'tablepick|moodshuffle|scrapboard|namehunt'; then
  echo 'ERROR: origin is another product' >&2
  exit 1
fi
printf '%s\n' '#!/bin/sh' 'case "$1" in' '  *Username*) echo x-access-token ;;' '  *Password*) sed -n "2p" /home/box/gh ;;' 'esac' > /tmp/gh-askpass.sh
chmod 700 /tmp/gh-askpass.sh
export GIT_ASKPASS=/tmp/gh-askpass.sh
export GIT_TERMINAL_PROMPT=0
git -c credential.helper= push -u origin main
rm -rf /tmp/namebatch-pages
mkdir -p /tmp/namebatch-pages
cp -a dist-pages/. /tmp/namebatch-pages/
cd /tmp/namebatch-pages
git init -b gh-pages
git -c user.name='Audie-glitch' -c user.email='Audie-glitch@users.noreply.github.com' add .
git -c user.name='Audie-glitch' -c user.email='Audie-glitch@users.noreply.github.com' commit -m "NameBatch GitHub Pages"
git remote add origin https://github.com/Audie-glitch/namebatch.git
git -c credential.helper= push -f origin gh-pages
gh api -X POST repos/Audie-glitch/namebatch/pages -f 'source[branch]=gh-pages' -f 'source[path]=/' || true
gh api repos/Audie-glitch/namebatch/pages --jq '{url:.html_url,status:.status}'
echo "=== Vercel ==="
cd /workspace/builds/namebatch
rm -rf .vercel
export VERCEL_TOKEN="$(python3 -c 'from pathlib import Path; print(Path("/home/box/vercel").read_text().strip().split(":")[-1])')"
npx --yes vercel@latest --yes --prod --name namebatch || echo VERCEL_FAIL
rm -f /tmp/gh-askpass.sh
echo DONE
