import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBClient, PutItemCommand, GetItemCommand, DeleteItemCommand, ScanCommand, UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';
import { randomUUID } from 'crypto';

const dynamodb = new DynamoDBClient({});
const TABLE_NAME = process.env.PRODUCTS_TABLE!;

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  inventory: number;
  createdAt: string;
  updatedAt: string;
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  console.log('Event:', JSON.stringify(event, null, 2));

  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  try {
    const httpMethod = event.httpMethod;
    const pathParameters = event.pathParameters;
    const productId = pathParameters?.id;

    switch (httpMethod) {
      case 'GET':
        if (productId) {
          return await getProduct(productId, headers);
        } else {
          return await getAllProducts(headers);
        }

      case 'POST':
        return await createProduct(JSON.parse(event.body || '{}'), headers);

      case 'PUT':
        if (!productId) {
          return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Product ID is required for updates' }),
          };
        }
        return await updateProduct(productId, JSON.parse(event.body || '{}'), headers);

      case 'DELETE':
        if (!productId) {
          return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Product ID is required for deletion' }),
          };
        }
        return await deleteProduct(productId, headers);

      case 'OPTIONS':
        return {
          statusCode: 200,
          headers,
          body: '',
        };

      default:
        return {
          statusCode: 405,
          headers,
          body: JSON.stringify({ error: 'Method not allowed' }),
        };
    }
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};

async function createProduct(productData: Partial<Product>, headers: any): Promise<APIGatewayProxyResult> {
  const { name, description, price, category, inventory } = productData;

  if (!name || !description || price === undefined || !category || inventory === undefined) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Name, description, price, category, and inventory are required' }),
    };
  }

  if (price < 0 || inventory < 0) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Price and inventory must be non-negative' }),
    };
  }

  const product: Product = {
    id: randomUUID(),
    name,
    description,
    price,
    category,
    inventory,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const command = new PutItemCommand({
    TableName: TABLE_NAME,
    Item: marshall(product),
  });

  await dynamodb.send(command);
  
  return {
    statusCode: 201,
    headers,
    body: JSON.stringify(product),
  };
}

async function getProduct(productId: string, headers: any): Promise<APIGatewayProxyResult> {
  const command = new GetItemCommand({
    TableName: TABLE_NAME,
    Key: marshall({ id: productId }),
  });

  const result = await dynamodb.send(command);

  if (!result.Item) {
    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: 'Product not found' }),
    };
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify(unmarshall(result.Item)),
  };
}

async function getAllProducts(headers: any): Promise<APIGatewayProxyResult> {
  const command = new ScanCommand({
    TableName: TABLE_NAME,
  });

  const result = await dynamodb.send(command);
  const products = result.Items?.map((item: any) => unmarshall(item)) || [];

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify(products),
  };
}

async function updateProduct(productId: string, productData: Partial<Product>, headers: any): Promise<APIGatewayProxyResult> {
  const { name, description, price, category, inventory } = productData;

  if (!name && !description && price === undefined && !category && inventory === undefined) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'At least one field is required for update' }),
    };
  }

  if ((price !== undefined && price < 0) || (inventory !== undefined && inventory < 0)) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Price and inventory must be non-negative' }),
    };
  }

  const updateExpression = [];
  const expressionAttributeNames: any = {};
  const expressionAttributeValues: any = {};

  if (name) {
    updateExpression.push('#name = :name');
    expressionAttributeNames['#name'] = 'name';
    expressionAttributeValues[':name'] = name;
  }

  if (description) {
    updateExpression.push('#description = :description');
    expressionAttributeNames['#description'] = 'description';
    expressionAttributeValues[':description'] = description;
  }

  if (price !== undefined) {
    updateExpression.push('#price = :price');
    expressionAttributeNames['#price'] = 'price';
    expressionAttributeValues[':price'] = price;
  }

  if (category) {
    updateExpression.push('#category = :category');
    expressionAttributeNames['#category'] = 'category';
    expressionAttributeValues[':category'] = category;
  }

  if (inventory !== undefined) {
    updateExpression.push('#inventory = :inventory');
    expressionAttributeNames['#inventory'] = 'inventory';
    expressionAttributeValues[':inventory'] = inventory;
  }

  updateExpression.push('#updatedAt = :updatedAt');
  expressionAttributeNames['#updatedAt'] = 'updatedAt';
  expressionAttributeValues[':updatedAt'] = new Date().toISOString();

  const command = new UpdateItemCommand({
    TableName: TABLE_NAME,
    Key: marshall({ id: productId }),
    UpdateExpression: `SET ${updateExpression.join(', ')}`,
    ExpressionAttributeNames: expressionAttributeNames,
    ExpressionAttributeValues: marshall(expressionAttributeValues),
    ConditionExpression: 'attribute_exists(id)',
    ReturnValues: 'ALL_NEW',
  });

  try {
    const result = await dynamodb.send(command);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(unmarshall(result.Attributes!)),
    };
  } catch (error: any) {
    if (error.name === 'ConditionalCheckFailedException') {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Product not found' }),
      };
    }
    throw error;
  }
}

async function deleteProduct(productId: string, headers: any): Promise<APIGatewayProxyResult> {
  const command = new DeleteItemCommand({
    TableName: TABLE_NAME,
    Key: marshall({ id: productId }),
    ConditionExpression: 'attribute_exists(id)',
  });

  try {
    await dynamodb.send(command);
    return {
      statusCode: 204,
      headers,
      body: '',
    };
  } catch (error: any) {
    if (error.name === 'ConditionalCheckFailedException') {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Product not found' }),
      };
    }
    throw error;
  }
}