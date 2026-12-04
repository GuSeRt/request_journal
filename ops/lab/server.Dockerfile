FROM docker:29-dind

RUN apk add --no-cache nginx openssh-server python3
COPY site.conf /etc/nginx/http.d/default.conf
COPY --chmod=0755 server-entrypoint.sh /usr/local/bin/lab-server

ENTRYPOINT ["/usr/local/bin/lab-server"]
