pipeline {
    agent any

    options {
        skipDefaultCheckout()
        disableConcurrentBuilds()
    }

    stages {
        stage('Получить код GitHub') {
            steps {
                deleteDir()
                checkout scm
                script {
                    def commit = sh(script: 'git rev-parse --short=12 HEAD', returnStdout: true).trim()
                    env.APP_IMAGE = 'request-journal:' + commit + '-' + env.BUILD_NUMBER
                }
            }
        }

        stage('Собрать Docker-образ') {
            steps {
                sh 'docker build --tag "$APP_IMAGE" .'
            }
        }

        stage('Запустить контейнер') {
            steps {
                sh 'sh ops/deploy-container.sh "$APP_IMAGE" request-journal-ci 8080'
            }
        }

        stage('Проверить контейнер по HTTP') {
            steps {
                sh 'curl --fail --silent --show-error --retry 5 --retry-connrefused http://builder:8080/ -o /dev/null'
            }
        }
    }
}
