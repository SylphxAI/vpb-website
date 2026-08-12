# Static HostDocument export served by unprivileged nginx (ksvc drop-ALL safe).
# Product SSOT remains Rust View trees; this image only ships the export artifact.
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/
EXPOSE 8080
# Image USER is non-root (101); conf listens 8080 for platform probes/STZ.
CMD ["nginx", "-g", "daemon off;"]
