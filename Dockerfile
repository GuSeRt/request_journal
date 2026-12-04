FROM nginx:1.28-alpine

COPY index.html styles.css app.js store.js /usr/share/nginx/html/
