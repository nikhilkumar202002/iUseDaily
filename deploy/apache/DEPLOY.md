# Deploy iUseDaily behind Apache

The bundle contains two directories. Use `apache/` as the domain’s document root and keep `backend/` outside it. Copy hidden files when installing the document root so Apache receives `apache/.htaccess`.

## Run the Next.js build

Install Node.js 24 and the pnpm version declared in `backend/package.json`. From the extracted bundle, run:

```sh
cd backend
pnpm install --prod --frozen-lockfile
pnpm start --hostname 127.0.0.1 --port 3001
```

Run that command under your host’s process manager so it starts on reboot. The app and Apache must run on the same host. The bundle runs a Next.js server for image optimization, streamed pages, and the Organizer release gate.

## Configure the Apache domain

Enable `mod_rewrite`, `mod_proxy`, `mod_proxy_http`, and `mod_headers`. Set the domain’s document root to the extracted `apache/` directory or copy its contents to the existing document root. Enable `AllowOverride FileInfo` and `Options FollowSymLinks` or `SymLinksIfOwnerMatch` for that directory.

Add the following to the domain’s virtual host, outside any `<Directory>` block. This keeps redirects on the public hostname when Next.js returns an absolute URL.

```apache
ProxyRequests Off
ProxyPassReverse "/" "http://127.0.0.1:3001/"
```

Use the host’s TLS configuration for HTTPS. The supplied rules forward the scheme Apache receives and leave ACME HTTP challenges to Apache. If a trusted load balancer terminates TLS instead, configure Apache to forward the public scheme.

Set `IUSEDAILY_SITE_URL` before running `pnpm build:apache` in the source project if the site’s public origin differs from `https://iusedaily.app`. Canonical URLs and the sitemap are generated at build time. Set `IUSEDAILY_CONTACT_EMAIL` before building to use a different support inbox from `app.iusedaily@gmail.com`.

After Apache is serving the bundle, check the homepage, `/tools`, `/tools/india`, `/sitemap.xml`, and `/pdf.worker.min.mjs` on the public domain. Requests to `/organizer/workspace` should return 404.
