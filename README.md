# 🛡️ SentinelStream - Real-time Sentiment Dashboard

System analizy danych w czasie rzeczywistym zbudowany na AWS (Serverless).

## 🚀 Architektura
- **Ingestia:** Amazon SQS (kolejka wiadomości).
- **Processing:** AWS Lambda (Node.js) + DynamoDB (NoSQL).
- **API:** API Gateway + Lambda.
- **Frontend:** S3 Static Website + Tailwind CSS + Chart.js.
- **IaC:** AWS CDK (TypeScript).

## 🛠️ Jak uruchomić?
1. Zainstaluj zależności: `npm install`
2. Wdróż w chmurze: `cdk deploy`
3. Wyślij testową wiadomość przez AWS CLI (SQS).