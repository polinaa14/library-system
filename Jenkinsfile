// Declarative Pipeline: сборка, проверка, образы, развёртывание в Kubernetes
pipeline {
  agent any
  environment {
    REGISTRY = 'registry.example.com/library'   // заменить на свой реестр
    TAG      = "${env.BUILD_NUMBER}"
    SERVICES = 'gateway user-service catalog-service loan-service report-service'
  }
  stages {
    stage('Checkout') {
      steps { checkout scm }
    }
    stage('Install') {
      steps {
        sh 'for s in $SERVICES; do (cd $s && npm ci || npm install); done'
      }
    }
    stage('Typecheck') {
      steps {
        sh 'for s in $SERVICES; do (cd $s && npm run typecheck); done'
      }
    }
    stage('Test') {
      steps {
        sh '(cd loan-service && npx tsx --test test/*.test.ts)'
        sh '(cd report-service && npx tsx --test test/*.test.ts)'
      }
    }
    stage('Build images') {
      steps {
        sh 'for s in $SERVICES; do docker build -t $REGISTRY/$s:$TAG ./$s; done'
      }
    }
    stage('Push images') {
      steps {
        withCredentials([usernamePassword(credentialsId: 'registry-creds', usernameVariable: 'U', passwordVariable: 'P')]) {
          sh 'echo "$P" | docker login $REGISTRY -u "$U" --password-stdin'
          sh 'for s in $SERVICES; do docker push $REGISTRY/$s:$TAG; done'
        }
      }
    }
    stage('Deploy') {
      when { branch 'main' }
      steps {
        withCredentials([file(credentialsId: 'kubeconfig', variable: 'KUBECONFIG')]) {
          sh 'kubectl apply -f k8s/'
          sh 'for s in $SERVICES; do kubectl -n library set image deployment/$s $s=$REGISTRY/$s:$TAG; done'
          sh 'for s in $SERVICES; do kubectl -n library rollout status deployment/$s --timeout=120s; done'
        }
      }
    }
  }
  post {
    failure { echo 'Сборка завершилась с ошибкой' }
  }
}
