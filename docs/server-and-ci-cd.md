# Server and CI/CD

How BNB Privacy runs on the VPS, and how a push to GitHub gets there.

## The server

| What | Where |
|---|---|
| Code (git checkout of `master`) | `/var/bnb-privacy-hackathon` |
| Web app (static files built by Vite) | `/var/www/payveil`, served by nginx |
| API | pm2 app `payveil-api`, listening on `127.0.0.1:5005` only |
| Database | MongoDB on `127.0.0.1:27017`, database `payveil` |
| nginx site | `/etc/nginx/sites-available/payveil` (copy of `deploy/nginx-payveil.conf`) |
| Secrets | `server/.env` and `client/.env` in the checkout. They are never in git |

nginx serves the web app and forwards `/api/` to the API. The API and MongoDB are not reachable from the
internet. pm2 starts the API again after a reboot.

To deploy by hand on the server, use either of these:

```bash
bash /var/bnb-privacy-hackathon/scripts/deploy-vps.sh                 # build and restart what is checked out
/usr/local/bin/payveil-deploy "$(git -C /var/bnb-privacy-hackathon rev-parse origin/master)"   # pull + deploy
```

`deploy-vps.sh` does the following:
1. Installs dependencies.
2. Compiles the contracts.
3. Syncs the ABIs and addresses.
4. Builds the web app and copies it to `/var/www/payveil`.
5. Reloads the API.
6. Fails if `/api/health` does not answer.

Logs: `pm2 logs payveil-api`.

## CI/CD (`.github/workflows/ci-cd.yml`)

**Every push and pull request** runs these checks:
- the contract tests
- the web app lint and build
- the API tests, against MongoDB and a local Hardhat chain

**A push to `master` that passes** is deployed:
1. GitHub Actions connects to the server over SSH with a deploy key.
2. That key can only run `/usr/local/bin/payveil-deploy`, which comes from `scripts/ci-deploy.sh`.
3. Actions sends just the commit SHA.
4. The server checks that the commit is on `origin/master`.
5. The server checks out that exact commit and runs `deploy-vps.sh`.

You can also start a deploy by hand: **Actions → CI/CD → Run workflow**.

### One-time setup on GitHub

1. **Deploy key, so the server can pull.** Go to Settings → Deploy keys → Add deploy key. Paste the public key
   from `~/.ssh/github_payveil.pub` on the server. Leave "Allow write access" off.
2. **Secrets, so Actions can reach the server.** Go to Settings → Secrets and variables → Actions → New
   repository secret:

   | Secret | Value |
   |---|---|
   | `DEPLOY_HOST` | the server IP |
   | `DEPLOY_USER` | the SSH user that owns `/var/bnb-privacy-hackathon` |
   | `DEPLOY_SSH_KEY` | the private CI key (the whole file, including the BEGIN and END lines) |
   | `DEPLOY_KNOWN_HOSTS` | output of `ssh-keyscan -t ed25519 <server IP>` (the line without `#`) |

The deploy job uses the GitHub environment `production`. GitHub creates it on the first run. You can add
required reviewers to it if deploys should wait for approval.

### Contract addresses

`npm run sync-abi` merges addresses into `client/src/contracts/deployments.json` instead of replacing them. A
BSC testnet deploy done anywhere (a laptop, or the server) therefore survives a server build, as long as the
updated `deployments.json` is committed.

## Domain and HTTPS

The live site is **https://bnbprivacy.store**. Both `bnbprivacy.store` and `www` have DNS A records pointing at
the server. nginx redirects `http://`, `www.` and the bare IP to that address.

The certificate comes from Let's Encrypt and covers both names. It was issued with:

```bash
sudo certbot certonly --webroot -w /var/www/letsencrypt -d bnbprivacy.store -d www.bnbprivacy.store \
  --deploy-hook "systemctl reload nginx"
```

certbot's timer renews the certificate automatically and reloads nginx. Renewal challenges are served from
`/var/www/letsencrypt`, because each deploy wipes `/var/www/payveil`.

`CLIENT_ORIGIN` in `server/.env` must list `https://bnbprivacy.store`. Sign-in (SIWE) only accepts the sites
listed there.

If you change `deploy/nginx-payveil.conf`, install it with:

```bash
sudo cp deploy/nginx-payveil.conf /etc/nginx/sites-available/payveil && sudo nginx -t && sudo systemctl reload nginx
```
