# Serverless Microservices with AWS CDK

This project demonstrates a complete serverless microservices architecture using AWS CDK (TypeScript), Docker, and CI/CD pipelines.

## Architecture Overview

The project implements 3 microservices:

- **User Service**: Handles user registration, authentication, and user management
- **Product Service**: Manages product catalog and inventory
- **Order Service**: Processes orders and integrates with user and product services

## Infrastructure Components

- **AWS Lambda**: Serverless compute for each microservice
- **API Gateway**: REST API endpoints with CORS support
- **DynamoDB**: NoSQL database for data persistence
- **CloudFormation**: Infrastructure as Code via AWS CDK
- **Docker**: Containerization for local development
- **GitHub Actions**: CI/CD pipeline for automated deployment

## Quick Start

### Prerequisites

- Node.js 18+
- AWS CLI configured
- Docker and Docker Compose
- AWS CDK CLI (`npm install -g aws-cdk`)

### Local Development

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd cdk_project
   npm install
   npm run install:services
   ```

2. **Start local development environment:**
   ```bash
   npm run dev
   ```

   This will start:
   - DynamoDB Local on port 8000
   - User Service on port 3000
   - Product Service on port 3001
   - Order Service on port 3002
   - API Gateway (nginx) on port 8080

3. **Test the APIs:**
   ```bash
   # Health check
   curl http://localhost:8080/health

   # Register a user
   curl -X POST http://localhost:8080/api/users/register \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","name":"Test User","password":"password123"}'

   # Create a product
   curl -X POST http://localhost:8080/api/products \
     -H "Content-Type: application/json" \
     -d '{"name":"Test Product","description":"A test product","price":29.99,"inventory":100,"category":"electronics"}'
   ```

### AWS Deployment

1. **Bootstrap CDK (first time only):**
   ```bash
   npm run cdk:bootstrap
   ```

2. **Deploy to AWS:**
   ```bash
   npm run cdk:deploy
   ```

3. **Clean up:**
   ```bash
   npm run cdk:destroy
   ```

## Project Structure

```
cdk_project/
├── .github/                    # GitHub Actions workflows
│   ├── copilot-instructions.md # Project-specific instructions
│   └── workflows/
│       └── deploy.yml          # CI/CD pipeline
├── bin/                        # CDK app entry point
│   └── app.ts
├── lib/                        # CDK stack definitions
│   └── microservices-stack.ts
├── services/                   # Microservices
│   ├── user-service/
│   │   ├── Dockerfile
│   │   ├── index.ts
│   │   └── package.json
│   ├── product-service/
│   │   ├── Dockerfile
│   │   ├── index.ts
│   │   └── package.json
│   └── order-service/
│       ├── Dockerfile
│       ├── index.ts
│       └── package.json
├── docker-compose.yml          # Local development setup
├── nginx.conf                  # API Gateway configuration
├── package.json                # Main project dependencies
├── tsconfig.json              # TypeScript configuration
└── cdk.json                   # CDK configuration
```

## API Endpoints

### User Service (`/api/users`)
- `POST /api/users/register` - Register a new user
- `POST /api/users/login` - User login
- `GET /api/users` - Get all users
- `GET /api/users/{id}` - Get user by ID

### Product Service (`/api/products`)
- `GET /api/products` - Get all products
- `GET /api/products/{id}` - Get product by ID
- `POST /api/products` - Create a new product
- `PUT /api/products/{id}` - Update a product
- `DELETE /api/products/{id}` - Delete a product

### Order Service (`/api/orders`)
- `GET /api/orders` - Get all orders
- `GET /api/orders/{id}` - Get order by ID
- `GET /api/orders/user/{userId}` - Get orders by user
- `POST /api/orders` - Create a new order
- `PUT /api/orders/{id}/status` - Update order status

## Development Workflow

### Local Development
1. Make changes to service code
2. Services auto-reload via Docker volumes
3. Test using the API Gateway at `http://localhost:8080`

### Deployment Pipeline
1. Push to `develop` branch → Deploy to staging
2. Push to `main` branch → Deploy to production
3. Pull requests → Run tests and security scans

### CI/CD Pipeline Features
- TypeScript compilation
- Linting and security scanning
- Docker image building and pushing to ECR
- Automated CDK deployment
- Integration and smoke tests
- Deployment notifications

## Environment Variables

### Local Development
Set in `docker-compose.yml`:
- `DYNAMODB_ENDPOINT` - Local DynamoDB endpoint
- `*_TABLE` - Table names for each service
- `JWT_SECRET` - JWT signing secret

### Production
Set via CDK environment variables:
- DynamoDB table names are auto-generated
- Use AWS Secrets Manager for sensitive data

## Monitoring and Logging

- CloudWatch Logs for Lambda functions
- CloudWatch Metrics for performance monitoring
- X-Ray tracing for distributed request tracking
- API Gateway access logs

## Security Best Practices

- CORS configuration for API Gateway
- IAM roles with least privilege
- VPC configuration for sensitive workloads
- Security scanning in CI/CD pipeline
- Environment-specific configurations

## Troubleshooting

### Common Issues

1. **Docker build failures**: Ensure Node.js version compatibility
2. **CDK deployment errors**: Check AWS credentials and permissions
3. **Local services not accessible**: Verify Docker networking and port mappings

### Debugging

1. **Check service logs:**
   ```bash
   npm run docker:logs
   ```

2. **Access DynamoDB Local:**
   ```bash
   aws dynamodb list-tables --endpoint-url http://localhost:8000
   ```

3. **CDK diff before deployment:**
   ```bash
   npx cdk diff
   ```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## Learning Resources

- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [AWS Lambda Best Practices](https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html)
- [DynamoDB Best Practices](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/best-practices.html)
- [Serverless Architecture Patterns](https://aws.amazon.com/serverless/)

## License

MIT License - see LICENSE file for details.