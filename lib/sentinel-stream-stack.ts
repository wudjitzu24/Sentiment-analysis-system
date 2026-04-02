import * as cdk from 'aws-cdk-lib';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import { SqsEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';
import { Construct } from 'constructs';

// Dalsza część klasy SentinelStreamStack...

export class SentinelStreamStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 1. Kolejka SQS - Punkt wejścia dla surowych danych
    const queue = new sqs.Queue(this, 'SentinelQueue');

    // 2. Tabela DynamoDB - Magazyn wyników
    const table = new dynamodb.Table(this, 'SentimentResults', {
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'timestamp', type: dynamodb.AttributeType.NUMBER },
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // 3. Lambda Procesor - Logika przetwarzania SQS -> DynamoDB
    const processorLambda = new lambda.Function(this, 'StreamProcessor', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda/processor'),
      environment: {
        TABLE_NAME: table.tableName,
      },
    });

    // Uprawnienia dla procesora
    queue.grantConsumeMessages(processorLambda);
    processorLambda.addEventSource(new SqsEventSource(queue));
    table.grantWriteData(processorLambda);

    // 4. Lambda Query - Logika odczytu danych dla API
    const queryLambda = new lambda.Function(this, 'QueryHandler', {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'query.handler',
      code: lambda.Code.fromAsset('lambda/processor'),
      environment: {
        TABLE_NAME: table.tableName,
      },
    });

    table.grantReadData(queryLambda);

    // 5. API Gateway - Publiczny punkt dostępu do danych (REST API)
    const api = new apigateway.RestApi(this, 'SentinelApi', {
      restApiName: 'Sentiment Service',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
      },
    });

    const results = api.root.addResource('results');
    const userResults = results.addResource('{userId}');
    userResults.addMethod('GET', new apigateway.LambdaIntegration(queryLambda));

    // 6. Hosting S3 dla Dashboardu (Frontend)
    const websiteBucket = new s3.Bucket(this, 'SentinelDashboardBucket', {
      websiteIndexDocument: 'index.html',
      publicReadAccess: true,
      blockPublicAccess: new s3.BlockPublicAccess({
        blockPublicAcls: false,
        blockPublicPolicy: false,
        ignorePublicAcls: false,
        restrictPublicBuckets: false,
      }),
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      objectOwnership: s3.ObjectOwnership.OBJECT_WRITER,
    });

    // 7. Deployment frontendu - Wrzucenie plików z folderu /frontend do S3
    new s3deploy.BucketDeployment(this, 'DeployDashboard', {
      sources: [s3deploy.Source.asset('./frontend')],
      destinationBucket: websiteBucket,
    });

    // 8. Wyjścia (Outputs) - Linki widoczne w terminalu po deployu
    new cdk.CfnOutput(this, 'DashboardUrl', {
      value: websiteBucket.bucketWebsiteUrl,
      description: 'Adres URL Twojego Dashboardu',
    });

    new cdk.CfnOutput(this, 'ApiEndpoint', {
      value: api.url,
      description: 'Adres URL Twojego API',
    });
  }
}