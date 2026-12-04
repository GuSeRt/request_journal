#!/bin/sh
set -eu

umask 077
mkdir -p /lab-ssh /root/.ssh /run/nginx
if [ ! -s /lab-ssh/id_ed25519 ]; then
    ssh-keygen -q -t ed25519 -N '' -f /lab-ssh/id_ed25519
fi
chown 1000:1000 /lab-ssh/id_ed25519
install -m 0600 /lab-ssh/id_ed25519.pub /root/.ssh/authorized_keys

ssh-keygen -A
awk '{print "server", $1, $2}' /etc/ssh/ssh_host_ed25519_key.pub > /lab-ssh/known_hosts
chmod 0644 /lab-ssh/known_hosts

# Public-key login is the only SSH authentication path on this local lab server.
passwd -d root >/dev/null
/usr/sbin/sshd -o PermitRootLogin=prohibit-password \
    -o PasswordAuthentication=no -o KbdInteractiveAuthentication=no \
    -o PermitEmptyPasswords=no
nginx

exec dockerd-entrypoint.sh dockerd --host=unix:///var/run/docker.sock
