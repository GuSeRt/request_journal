FROM docker:29-cli AS docker_cli

FROM jenkins/jenkins:lts-jdk21

USER root
COPY --from=docker_cli /usr/local/bin/docker /usr/local/bin/docker
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl openssh-client python3 python3-venv \
    && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /opt/ansible \
    && /opt/ansible/bin/pip install --no-cache-dir ansible-core==2.20.10

ENV PATH="/opt/ansible/bin:$PATH"
USER jenkins
RUN jenkins-plugin-cli --plugins workflow-aggregator pipeline-model-definition git
COPY --chown=jenkins:jenkins jenkins-jobs.groovy /usr/share/jenkins/ref/init.groovy.d/01-lab-jobs.groovy.override
