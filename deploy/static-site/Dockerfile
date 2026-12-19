# Image for a small static site (i-vioo, client previews) served behind Caddy.
FROM nginx:1.27-alpine
COPY deploy/static-site/nginx.conf /etc/nginx/conf.d/default.conf
COPY site/ /usr/share/nginx/html/
