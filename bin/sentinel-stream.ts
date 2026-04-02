import * as cdk from 'aws-cdk-lib';
import { SentinelStreamStack } from '../lib/sentinel-stream-stack';

const app = new cdk.App();
new SentinelStreamStack(app, 'SentinelSqsStack', { // Tu zostawiamy SentinelSqsStack jako ID w AWS
  env: { region: 'eu-west-1' },
});