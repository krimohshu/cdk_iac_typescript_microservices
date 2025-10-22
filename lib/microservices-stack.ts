import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import * as path from 'path';

export class MicroservicesStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // DynamoDB Tables
    const usersTable = new dynamodb.Table(this, 'UsersTable', {
      tableName: 'users',
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const productsTable = new dynamodb.Table(this, 'ProductsTable', {
      tableName: 'products',
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const ordersTable = new dynamodb.Table(this, 'OrdersTable', {
      tableName: 'orders',
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Lambda Functions for User Service
    const userLambda = new lambda.Function(this, 'UserServiceLambda', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../services/user-service')),
      environment: {
        USERS_TABLE: usersTable.tableName,
      },
    });

    // Lambda Functions for Product Service
    const productLambda = new lambda.Function(this, 'ProductServiceLambda', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../services/product-service')),
      environment: {
        PRODUCTS_TABLE: productsTable.tableName,
      },
    });

    // Lambda Functions for Order Service
    const orderLambda = new lambda.Function(this, 'OrderServiceLambda', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../services/order-service')),
      environment: {
        ORDERS_TABLE: ordersTable.tableName,
        USERS_TABLE: usersTable.tableName,
        PRODUCTS_TABLE: productsTable.tableName,
      },
    });

    // Grant DynamoDB permissions
    usersTable.grantReadWriteData(userLambda);
    productsTable.grantReadWriteData(productLambda);
    ordersTable.grantReadWriteData(orderLambda);
    usersTable.grantReadData(orderLambda);
    productsTable.grantReadData(orderLambda);

    // API Gateway
    const api = new apigateway.RestApi(this, 'MicroservicesApi', {
      restApiName: 'Microservices API',
      description: 'API for serverless microservices',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    // User Service API
    const userResource = api.root.addResource('users');
    userResource.addMethod('GET', new apigateway.LambdaIntegration(userLambda));
    userResource.addMethod('POST', new apigateway.LambdaIntegration(userLambda));
    
    const userIdResource = userResource.addResource('{id}');
    userIdResource.addMethod('GET', new apigateway.LambdaIntegration(userLambda));
    userIdResource.addMethod('PUT', new apigateway.LambdaIntegration(userLambda));
    userIdResource.addMethod('DELETE', new apigateway.LambdaIntegration(userLambda));

    // Product Service API
    const productResource = api.root.addResource('products');
    productResource.addMethod('GET', new apigateway.LambdaIntegration(productLambda));
    productResource.addMethod('POST', new apigateway.LambdaIntegration(productLambda));
    
    const productIdResource = productResource.addResource('{id}');
    productIdResource.addMethod('GET', new apigateway.LambdaIntegration(productLambda));
    productIdResource.addMethod('PUT', new apigateway.LambdaIntegration(productLambda));
    productIdResource.addMethod('DELETE', new apigateway.LambdaIntegration(productLambda));

    // Order Service API
    const orderResource = api.root.addResource('orders');
    orderResource.addMethod('GET', new apigateway.LambdaIntegration(orderLambda));
    orderResource.addMethod('POST', new apigateway.LambdaIntegration(orderLambda));
    
    const orderIdResource = orderResource.addResource('{id}');
    orderIdResource.addMethod('GET', new apigateway.LambdaIntegration(orderLambda));
    orderIdResource.addMethod('PUT', new apigateway.LambdaIntegration(orderLambda));
    orderIdResource.addMethod('DELETE', new apigateway.LambdaIntegration(orderLambda));

    // Outputs
    new cdk.CfnOutput(this, 'ApiGatewayUrl', {
      value: api.url,
      description: 'API Gateway URL',
    });

    new cdk.CfnOutput(this, 'UsersTableName', {
      value: usersTable.tableName,
      description: 'Users DynamoDB Table Name',
    });

    new cdk.CfnOutput(this, 'ProductsTableName', {
      value: productsTable.tableName,
      description: 'Products DynamoDB Table Name',
    });

    new cdk.CfnOutput(this, 'OrdersTableName', {
      value: ordersTable.tableName,
      description: 'Orders DynamoDB Table Name',
    });
  }
}