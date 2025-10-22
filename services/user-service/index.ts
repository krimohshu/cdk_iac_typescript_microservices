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

interface User {
  id: string;
  email: string;
  name: string;
  password: string;
  createdAt: string;
}

interface UserRequest {
  email: string;
  name: string;
  password: string;
}

interface LoginRequest {
  email: string;
  password: string;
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
        if (path === '/users') {
          return await getUsers();
        } else if (path.startsWith('/users/')) {
          const userId = path.split('/')[2];
          return await getUser(userId);
        }
        break;

      case 'POST':
        if (path === '/users/register') {
          return await registerUser(JSON.parse(event.body || '{}'));
        } else if (path === '/users/login') {
          return await loginUser(JSON.parse(event.body || '{}'));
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

async function registerUser(userData: UserRequest): Promise<APIGatewayProxyResult> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE',
  };

  try {
    // Validate input
    if (!userData.email || !userData.name || !userData.password) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Email, name, and password are required' }),
      };
    }

    // Check if user already exists
    const existingUser = await dynamoDbStub.send({
      TableName: process.env.USERS_TABLE!,
      Key: { email: userData.email },
    });

    if (existingUser.Item) {
      return {
        statusCode: 409,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'User already exists' }),
      };
    }

    // Hash password (in real implementation, use bcrypt)
    const hashedPassword = userData.password; // Simplified for demo

    // Create user
    const user: User = {
      id: uuidv4(),
      email: userData.email,
      name: userData.name,
      password: hashedPassword,
      createdAt: new Date().toISOString(),
    };

    await dynamoDbStub.send({
      TableName: process.env.USERS_TABLE!,
      Item: user,
    });

    // Remove password from response
    const { password, ...userResponse } = user;

    return {
      statusCode: 201,
      headers: corsHeaders,
      body: JSON.stringify({ 
        message: 'User created successfully', 
        user: userResponse 
      }),
    };
  } catch (error) {
    console.error('Registration error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Failed to register user' }),
    };
  }
}

async function loginUser(loginData: LoginRequest): Promise<APIGatewayProxyResult> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE',
  };

  try {
    // Validate input
    if (!loginData.email || !loginData.password) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Email and password are required' }),
      };
    }

    // Get user
    const result = await dynamoDbStub.send({
      TableName: process.env.USERS_TABLE!,
      Key: { email: loginData.email },
    });

    if (!result.Item) {
      return {
        statusCode: 401,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Invalid credentials' }),
      };
    }

    const user = result.Item as User;

    // Verify password (in real implementation, use bcrypt.compare)
    if (loginData.password !== user.password) {
      return {
        statusCode: 401,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Invalid credentials' }),
      };
    }

    // Generate simple token (in real implementation, use JWT)
    const token = `token-${user.id}-${Date.now()}`;

    // Remove password from response
    const { password, ...userResponse } = user;

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({
        message: 'Login successful',
        token,
        user: userResponse,
      }),
    };
  } catch (error) {
    console.error('Login error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Failed to login' }),
    };
  }
}

async function getUsers(): Promise<APIGatewayProxyResult> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE',
  };

  try {
    const result = await dynamoDbStub.send({
      TableName: process.env.USERS_TABLE!,
      ProjectionExpression: 'id, email, #name, createdAt',
      ExpressionAttributeNames: {
        '#name': 'name',
      },
    });

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ users: result.Items || [] }),
    };
  } catch (error) {
    console.error('Get users error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Failed to get users' }),
    };
  }
}

async function getUser(userId: string): Promise<APIGatewayProxyResult> {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE',
  };

  try {
    const result = await dynamoDbStub.send({
      TableName: process.env.USERS_TABLE!,
      Key: { id: userId },
      ProjectionExpression: 'id, email, #name, createdAt',
      ExpressionAttributeNames: {
        '#name': 'name',
      },
    });

    if (!result.Item) {
      return {
        statusCode: 404,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'User not found' }),
      };
    }

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ user: result.Item }),
    };
  } catch (error) {
    console.error('Get user error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Failed to get user' }),
    };
  }
}