import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

// Simplified implementation without external dependencies for now
const dynamoDbStub = {
  send: async (command: any) => {
    // Mock implementation for demo
    console.log('DynamoDB command:', command);
    return { Item: null, Items: [] };
  }
};

const uuidv4 = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  userId: string;
  userEmail: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

interface OrderRequest {
  userId: string;
  userEmail: string;
  items: {
    productId: string;
    quantity: number;
  }[];
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE',
  };

  try {
    const httpMethod = event.httpMethod;
    const path = event.path;

    console.log(`Processing ${httpMethod} request to ${path}`);

    switch (httpMethod) {
      case 'GET':
        if (path === '/orders') {
          return await getOrders();
        } else if (path.startsWith('/orders/')) {
          const orderId = path.split('/')[2];
          return await getOrder(orderId);
        } else if (path.startsWith('/orders/user/')) {
          const userId = path.split('/')[3];
          return await getUserOrders(userId);
        }
        break;

      case 'POST':
        if (path === '/orders') {
          return await createOrder(JSON.parse(event.body || '{}'));
        }
        break;

      case 'PUT':
        if (path.startsWith('/orders/') && path.includes('/status')) {
          const orderId = path.split('/')[2];
          return await updateOrderStatus(orderId, JSON.parse(event.body || '{}'));
        }
        break;

      default:
        return {
          statusCode: 405,
          headers: corsHeaders,
          body: JSON.stringify({ error: 'Method not allowed' }),
        };
    }

    return {
      statusCode: 404,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Route not found' }),
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};

async function createOrder(orderData: OrderRequest): Promise<APIGatewayProxyResult> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE',
  };

  try {
    // Validate input
    if (!orderData.userId || !orderData.userEmail || !orderData.items || orderData.items.length === 0) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'UserId, userEmail, and items are required' }),
      };
    }

    // Mock product lookup and price calculation
    const orderItems: OrderItem[] = [];
    let totalAmount = 0;

    for (const item of orderData.items) {
      // In real implementation, fetch product details from product service
      const mockProduct = {
        id: item.productId,
        name: `Product ${item.productId}`,
        price: 10.99, // Mock price
      };

      const orderItem: OrderItem = {
        productId: item.productId,
        productName: mockProduct.name,
        quantity: item.quantity,
        price: mockProduct.price,
      };

      orderItems.push(orderItem);
      totalAmount += mockProduct.price * item.quantity;
    }

    // Create order
    const order: Order = {
      id: uuidv4(),
      userId: orderData.userId,
      userEmail: orderData.userEmail,
      items: orderItems,
      totalAmount,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await dynamoDbStub.send({
      TableName: process.env.ORDERS_TABLE!,
      Item: order,
    });

    return {
      statusCode: 201,
      headers: corsHeaders,
      body: JSON.stringify({ 
        message: 'Order created successfully', 
        order 
      }),
    };
  } catch (error) {
    console.error('Create order error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Failed to create order' }),
    };
  }
}

async function getOrders(): Promise<APIGatewayProxyResult> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE',
  };

  try {
    const result = await dynamoDbStub.send({
      TableName: process.env.ORDERS_TABLE!,
    });

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ orders: result.Items || [] }),
    };
  } catch (error) {
    console.error('Get orders error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Failed to get orders' }),
    };
  }
}

async function getOrder(orderId: string): Promise<APIGatewayProxyResult> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE',
  };

  try {
    const result = await dynamoDbStub.send({
      TableName: process.env.ORDERS_TABLE!,
      Key: { id: orderId },
    });

    if (!result.Item) {
      return {
        statusCode: 404,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Order not found' }),
      };
    }

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ order: result.Item }),
    };
  } catch (error) {
    console.error('Get order error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Failed to get order' }),
    };
  }
}

async function getUserOrders(userId: string): Promise<APIGatewayProxyResult> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE',
  };

  try {
    // In real implementation, use GSI or Query with userId
    const result = await dynamoDbStub.send({
      TableName: process.env.ORDERS_TABLE!,
      FilterExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': userId,
      },
    });

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ orders: result.Items || [] }),
    };
  } catch (error) {
    console.error('Get user orders error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Failed to get user orders' }),
    };
  }
}

async function updateOrderStatus(orderId: string, statusData: { status: string }): Promise<APIGatewayProxyResult> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE',
  };

  try {
    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    
    if (!statusData.status || !validStatuses.includes(statusData.status)) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ 
          error: 'Invalid status. Valid statuses are: ' + validStatuses.join(', ') 
        }),
      };
    }

    // Get existing order
    const existingOrder = await dynamoDbStub.send({
      TableName: process.env.ORDERS_TABLE!,
      Key: { id: orderId },
    });

    if (!existingOrder.Item) {
      return {
        statusCode: 404,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Order not found' }),
      };
    }

    // Update order status
    const updatedOrder = {
      ...(existingOrder.Item as any),
      status: statusData.status,
      updatedAt: new Date().toISOString(),
    };

    await dynamoDbStub.send({
      TableName: process.env.ORDERS_TABLE!,
      Item: updatedOrder,
    });

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ 
        message: 'Order status updated successfully', 
        order: updatedOrder 
      }),
    };
  } catch (error) {
    console.error('Update order status error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Failed to update order status' }),
    };
  }
}