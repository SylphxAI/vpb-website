# Static HostDocument export served by nginx.
# Product SSOT remains Rust View trees; this image only ships the export artifact.
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/
EXPOSE 8080
# nginx image defaults to 80; our conf uses 8080 for non-root-friendly platform
CMD ["nginx", "-g", "daemon off;"]
